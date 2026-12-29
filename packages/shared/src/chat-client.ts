import { io, type Socket } from 'socket.io-client';
import { ApiError, ChatApi } from './api';
import { t, translateError } from './i18n';
import type {
  AttachmentDraft,
  AttachmentGroup,
  Conversation,
  Folder,
  FolderDraft,
  Group,
  HistoryPage,
  Message,
  PendingMessage,
  Quote,
  ThreadMessage,
  User,
} from './types';

export interface Thread {
  messages: ThreadMessage[];
  hasMore: boolean;
  loadingOlder: boolean;
}

export interface ChatState {
  connected: boolean;
  /** null, пока список ни разу не загрузился */
  conversations: Conversation[] | null;
  /** Открытые диалоги. Нет ключа: история ещё не загружена */
  threads: Record<string, Thread>;
  /** Кто сейчас печатает: id людей по id диалога */
  typing: Record<string, string[]>;
  folders: Folder[];
  error: string | null;
}

/** Как теперь выглядит группа */
interface GroupUpdate extends Group {
  conversationId: string;
  name: string;
  avatarUrl: string | null;
}

type Failure = { ok: false; error: string };
type SendReply = { ok: true; message: Message } | Failure;

interface ServerEvents {
  'message:new': (message: Message) => void;
  'message:deleted': (event: {
    conversationId: string;
    messageId: number;
  }) => void;
  'conversation:deleted': (event: { conversationId: string }) => void;
  'group:updated': (group: GroupUpdate) => void;
  'message:read': (event: {
    conversationId: string;
    userId: string;
    messageId: number;
  }) => void;
  typing: (event: {
    conversationId: string;
    userId: string;
    typing: boolean;
  }) => void;
  'user:updated': (user: User) => void;
  folders: (folders: Folder[]) => void;
  presence: (event: {
    userId: string;
    online: boolean;
    lastSeenAt: string | null;
  }) => void;
}

interface ClientEvents {
  'message:send': (
    message: {
      conversationId: string;
      clientId: string;
      text: string;
      attachmentId?: string;
      replyToId?: number;
    },
    reply: (result: SendReply) => void,
  ) => void;
  'message:forward': (
    event: { messageId: number; clientId: string; conversationId?: string },
    reply: (result: SendReply) => void,
  ) => void;
  'message:delete': (
    event: { messageId: number; forEveryone: boolean },
    reply: (result: { ok: true } | Failure) => void,
  ) => void;
  'conversation:delete': (
    event: { conversationId: string; forEveryone: boolean },
    reply: (result: { ok: true } | Failure) => void,
  ) => void;
  'message:read': (event: {
    conversationId: string;
    messageId: number;
  }) => void;
  typing: (event: { conversationId: string; typing: boolean }) => void;
}

const SEND_TIMEOUT_MS = 8_000;
const TYPING_REPEAT_MS = 2_000;
const TYPING_EXPIRES_MS = 5_000;

export interface ChatClientOptions {
  baseUrl: string;
  token: string;
  userId: string;
  /** Токен истёк или отозван: приложению пора показать экран входа */
  onUnauthorized: () => void;
  /** Сменилось своё имя или фото, возможно на другом устройстве */
  onProfile?: (me: User) => void;
}

/**
 * Состояние чата и работа с сервером. Не зависит от React, поэтому веб
 * и мобильное приложение используют один и тот же класс.
 */
export class ChatClient {
  readonly userId: string;
  private readonly api: ChatApi;
  private readonly socket: Socket<ServerEvents, ClientEvents>;
  private readonly onUnauthorized: () => void;
  private readonly onProfile?: (me: User) => void;
  private readonly listeners = new Set<() => void>();
  private readonly typingTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  /** Загрузки, которые ещё можно отменить, по clientId */
  private readonly uploads = new Map<string, AbortController>();
  /** Удалённые сообщения: опоздавший ответ сервера не должен их вернуть */
  private readonly deleted = new Set<number>();
  private activeId: string | null = null;
  private lastTypingSentAt = 0;
  private state: ChatState = {
    connected: false,
    conversations: null,
    threads: {},
    typing: {},
    folders: [],
    error: null,
  };

  constructor({
    baseUrl,
    token,
    userId,
    onUnauthorized,
    onProfile,
  }: ChatClientOptions) {
    this.userId = userId;
    this.onUnauthorized = onUnauthorized;
    this.onProfile = onProfile;
    this.api = new ChatApi(baseUrl, token);
    this.socket = io(baseUrl, {
      auth: { token },
      autoConnect: false,
      forceNew: true,
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      this.set({ connected: true });
      // После обрыва могли пропустить события, поэтому перечитываем с сервера
      void this.refresh();
    });
    this.socket.on('disconnect', (reason) => {
      this.set({ connected: false, typing: {} });
      // Соединение закрыл сам сервер: вышли в соседней вкладке. Само оно
      // не вернётся, а новая попытка покажет, что вход закончился
      if (reason === 'io server disconnect') this.socket.connect();
    });
    this.socket.on('connect_error', (error) => {
      this.set({ connected: false });
      if (error.message === 'unauthorized') this.onUnauthorized();
    });
    this.socket.on('message:new', (message) => this.receive(message));
    this.socket.on('message:deleted', (event) =>
      this.applyDeleted(event.conversationId, event.messageId),
    );
    this.socket.on('conversation:deleted', (event) =>
      this.removeConversation(event.conversationId),
    );
    this.socket.on('group:updated', (group) => this.applyGroup(group));
    this.socket.on('message:read', (event) => this.applyRead(event));
    this.socket.on('presence', (event) => this.applyPresence(event));
    this.socket.on('typing', (event) => this.applyTyping(event));
    this.socket.on('user:updated', (user) => this.applyProfile(user));
    this.socket.on('folders', (folders) => this.set({ folders }));
  }

  // --- подписка для useSyncExternalStore ---

  getState = (): ChatState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  // --- действия ---

  start(): void {
    this.socket.connect();
    // Список грузим сразу: по HTTP он может прийти раньше, чем откроется сокет
    void this.refresh();
  }

  stop(): void {
    this.socket.disconnect();
    this.typingTimers.forEach(clearTimeout);
    this.typingTimers.clear();
    this.uploads.forEach((upload) => upload.abort());
  }

  /** Перечитать список и все открытые диалоги. */
  refresh = async (): Promise<void> => {
    await this.guard(async () => {
      const before = this.state.conversations ?? [];
      const loaded = await this.api.conversations();
      const fresh = loaded.map((conversation) =>
        this.newest(
          conversation,
          before.find((c) => c.id === conversation.id),
        ),
      );
      const known = new Set(loaded.map((c) => c.id));
      // Группу сервер отдаёт и пустую. Нет в списке: из неё исключили или её
      // удалили, пока не было связи
      before
        .filter((c) => c.group && !known.has(c.id))
        .forEach((c) => this.removeConversation(c.id));
      // Диалог без сообщений сервер в списке не отдаёт: его только что начали
      // или всё в нём удалили, пока не было связи
      const drafts = (this.state.conversations ?? [])
        .filter((c) => !known.has(c.id))
        .map((c) =>
          this.newest(
            { ...c, lastMessage: null, unreadCount: 0 },
            before.find(({ id }) => id === c.id),
          ),
        );
      this.set({
        conversations: [...drafts, ...fresh].sort(byFreshness),
        error: null,
      });
    });
    await Promise.all([
      this.guard(async () => this.set({ folders: await this.api.folders() })),
      this.guard(async () => this.onProfile?.(await this.api.me())),
      ...Object.keys(this.state.threads).map((id) => this.loadLatest(id)),
    ]);
  };

  searchUsers = (query: string): Promise<User[]> => this.api.searchUsers(query);

  async rename(displayName: string): Promise<void> {
    this.applyProfile(await this.api.rename(displayName));
  }

  async setAvatar(file: Blob): Promise<void> {
    this.applyProfile(await this.api.setAvatar(file));
  }

  async removeAvatar(): Promise<void> {
    this.applyProfile(await this.api.removeAvatar());
  }

  /** Создаёт папку, а если передан id, меняет существующую. */
  async saveFolder(draft: FolderDraft, id?: string): Promise<void> {
    const saved = id
      ? await this.api.updateFolder(id, draft)
      : await this.api.createFolder(draft);
    const { folders } = this.state;
    // Сокет мог прислать новый список раньше, чем пришёл ответ
    this.set({
      folders: folders.some((folder) => folder.id === saved.id)
        ? folders.map((folder) => (folder.id === saved.id ? saved : folder))
        : [...folders, saved],
    });
  }

  async removeFolder(id: string): Promise<void> {
    await this.api.removeFolder(id);
    this.set({
      folders: this.state.folders.filter((folder) => folder.id !== id),
    });
  }

  async openDirect(userId: string): Promise<string> {
    const conversation = await this.api.openDirect(userId);
    this.upsertConversation(conversation);
    return conversation.id;
  }

  async createGroup(name: string, userIds: string[]): Promise<string> {
    const conversation = await this.api.createGroup(name, userIds);
    this.upsertConversation(conversation);
    return conversation.id;
  }

  // Что изменилось в группе, ниже расскажут события: они приходят всем участникам
  // и на все устройства. Ответ нужен, только если сокет сейчас не на связи

  async renameGroup(id: string, name: string): Promise<void> {
    this.applyGroupReply(await this.api.renameGroup(id, name));
  }

  async setGroupAvatar(id: string, file: Blob): Promise<void> {
    this.applyGroupReply(await this.api.setGroupAvatar(id, file));
  }

  async removeGroupAvatar(id: string): Promise<void> {
    this.applyGroupReply(await this.api.removeGroupAvatar(id));
  }

  async addMembers(id: string, userIds: string[]): Promise<void> {
    this.applyGroupReply(await this.api.addMembers(id, userIds));
  }

  async removeMember(id: string, userId: string): Promise<void> {
    await this.api.removeMember(id, userId);
    this.patchConversation(id, (c) =>
      c.group
        ? {
            ...c,
            group: {
              ...c.group,
              members: c.group.members.filter((item) => item.id !== userId),
            },
          }
        : c,
    );
  }

  async leaveGroup(id: string): Promise<void> {
    await this.api.removeMember(id, this.userId);
    this.removeConversation(id);
  }

  /** Удаляет группу у всех. Может только создатель. */
  async removeGroup(id: string): Promise<void> {
    await this.api.removeGroup(id);
    this.removeConversation(id);
  }

  /** «Избранное»: сервер создаст его при первом обращении. */
  openSaved = (): Promise<string> => this.openDirect(this.userId);

  /** Без conversationId сообщение попадёт в «Избранное». */
  async forwardMessage(
    messageId: number,
    conversationId?: string,
  ): Promise<void> {
    const reply = await this.socket
      .timeout(SEND_TIMEOUT_MS)
      .emitWithAck('message:forward', {
        messageId,
        conversationId,
        clientId: createId(),
      })
      .catch(noAnswer);
    if (!reply.ok) throw new Error(translateError(reply.error));
    this.receive(reply.message);
  }

  /** Из ленты сообщение уберёт событие, которое пришлёт сервер. */
  async deleteMessage(messageId: number, forEveryone: boolean): Promise<void> {
    const reply = await this.socket
      .timeout(SEND_TIMEOUT_MS)
      .emitWithAck('message:delete', { messageId, forEveryone })
      .catch(noAnswer);
    if (!reply.ok) throw new Error(translateError(reply.error));
  }

  /** Из списка диалог уберёт событие, которое пришлёт сервер. */
  async deleteConversation(
    conversationId: string,
    forEveryone: boolean,
  ): Promise<void> {
    const reply = await this.socket
      .timeout(SEND_TIMEOUT_MS)
      .emitWithAck('conversation:delete', { conversationId, forEveryone })
      .catch(noAnswer);
    if (!reply.ok) throw new Error(translateError(reply.error));
  }

  /** Страница вложений для профиля, от новых к старым страницам. */
  sharedAttachments = (
    id: string,
    group: AttachmentGroup,
    before?: number,
  ): Promise<HistoryPage> => this.api.sharedAttachments(id, group, before);

  isDeleted = (messageId: number): boolean => this.deleted.has(messageId);

  /** Отметить прочитанным, не открывая диалог. */
  markRead(id: string): void {
    const conversation = this.conversation(id);
    if (!conversation?.unreadCount || !conversation.lastMessage) return;
    if (!this.socket.connected) return; // отметим после переподключения
    this.socket.emit('message:read', {
      conversationId: id,
      messageId: conversation.lastMessage.id,
    });
    this.patchConversation(id, (c) => ({ ...c, unreadCount: 0 }));
  }

  /** @returns false, если такого диалога нет */
  async openConversation(id: string): Promise<boolean> {
    try {
      if (!this.conversation(id)) {
        this.upsertConversation(await this.api.conversation(id));
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 400)
      ) {
        return false;
      }
      this.fail(error);
      return true;
    }
    if (!this.state.threads[id]) await this.loadLatest(id);
    return true;
  }

  async loadOlder(id: string): Promise<void> {
    const thread = this.state.threads[id];
    const oldest = thread?.messages.find((m) => m.id !== null);
    if (!thread?.hasMore || thread.loadingOlder || !oldest?.id) return;

    this.setThread(id, { ...thread, loadingOlder: true });
    try {
      const page = await this.api.history(id, oldest.id);
      const current = this.state.threads[id]!;
      // Пока грузили, лента могла перечитаться после обрыва и начаться с другого места
      const moved = current.messages[0]?.id !== oldest.id;
      if (moved && !this.deleted.has(oldest.id)) return;
      this.setThread(id, {
        messages: mergeMessages(current.messages, page.messages),
        hasMore: page.hasMore,
        loadingOlder: false,
      });
    } catch (error) {
      this.setThread(id, { ...this.state.threads[id]!, loadingOlder: false });
      this.fail(error);
    }
  }

  /** Догружает историю, пока сообщение не окажется в ленте. */
  async reveal(id: string, messageId: number): Promise<boolean> {
    for (;;) {
      const thread = this.state.threads[id];
      if (thread?.messages.some((m) => m.id === messageId)) return true;
      const oldest = thread?.messages.find((m) => m.id !== null)?.id;
      if (!thread?.hasMore || !oldest || oldest < messageId) return false;
      if (thread.loadingOlder) {
        // Страницу уже грузит прокрутка
        await new Promise((resolve) => setTimeout(resolve, 50));
        continue;
      }
      await this.loadOlder(id);
      // Не загрузилось: пробовать без конца незачем
      if (this.state.threads[id]?.messages[0]?.id === oldest) return false;
    }
  }

  send(conversationId: string, text: string, replyTo?: Quote): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.lastTypingSentAt = 0;
    const message = this.compose(conversationId, trimmed, { replyTo });
    this.putInThread(message);
    void this.deliver(message);
  }

  /** Каждый файл уходит отдельным сообщением. Подпись и цитата у первого. */
  async sendAttachments(
    conversationId: string,
    drafts: AttachmentDraft[],
    caption = '',
    replyTo?: Quote,
  ): Promise<void> {
    const messages = drafts.map((draft, index) =>
      this.compose(conversationId, index === 0 ? caption.trim() : '', {
        draft,
        replyTo: index === 0 ? replyTo : undefined,
      }),
    );
    messages.forEach((message) => this.putInThread(message));
    // По очереди, иначе маленький файл обогнал бы большой и порядок сбился
    for (const message of messages) {
      if (this.isPending(message)) await this.deliver(message);
    }
  }

  /** Передумали отправлять: останавливаем загрузку и убираем из ленты. */
  cancel(message: PendingMessage): void {
    const thread = this.state.threads[message.conversationId];
    if (!thread) return;
    this.setThread(message.conversationId, {
      ...thread,
      messages: thread.messages.filter(
        (m) => m.id !== null || m.clientId !== message.clientId,
      ),
    });
    this.uploads.get(message.clientId)?.abort();
    message.draft?.release();
  }

  /** Тот же clientId, поэтому дубля не будет, даже если первая попытка дошла. */
  retry(message: PendingMessage): void {
    const again: PendingMessage = {
      ...message,
      status: 'sending',
      progress: message.attachmentId ? 1 : 0,
    };
    this.putInThread(again);
    void this.deliver(again);
  }

  /** Диалог, который человек видит прямо сейчас: его сообщения сразу прочитаны. */
  setActive(id: string | null): void {
    this.activeId = id;
    if (id) this.markRead(id);
  }

  notifyTyping(conversationId: string): void {
    const now = Date.now();
    if (
      !this.socket.connected ||
      now - this.lastTypingSentAt < TYPING_REPEAT_MS
    )
      return;
    this.lastTypingSentAt = now;
    this.socket.emit('typing', { conversationId, typing: true });
  }

  // --- события сервера ---

  private receive(message: Message): void {
    const id = message.conversationId;
    const thread = this.state.threads[id];
    if (thread) {
      this.setThread(id, {
        ...thread,
        messages: mergeMessages(thread.messages, [message]),
      });
    }

    if (this.deleted.has(message.id)) return;

    const incoming = message.senderId !== this.userId;
    if (incoming) this.setTyping(id, message.senderId, false);

    const conversation = this.conversation(id);
    if (!conversation) {
      // Нам написал кто-то новый
      void this.guard(async () => {
        const fresh = await this.api.conversation(id);
        // Пока спрашивали, переписку могли удалить
        if (fresh.lastMessage) this.upsertConversation(fresh);
      });
      return;
    }
    if (conversation.lastMessage && conversation.lastMessage.id >= message.id)
      return;
    this.upsertConversation({
      ...conversation,
      lastMessage: message,
      unreadCount: conversation.unreadCount + (incoming ? 1 : 0),
    });
    if (incoming && this.activeId === id) this.markRead(id);
  }

  private applyDeleted(id: string, messageId: number): void {
    this.deleted.add(messageId);
    const thread = this.state.threads[id];
    if (thread) {
      this.setThread(id, thread);
      // Удалили всё, что было на экране, а выше есть ещё
      if (thread.hasMore && !this.state.threads[id]!.messages.length)
        void this.loadLatest(id);
    }

    const before = this.conversation(id);
    if (!before) return;
    if (before.lastMessage?.id !== messageId && !before.unreadCount) return;
    // Что теперь последнее и сколько непрочитанных, точно знает только сервер
    void this.guard(async () => {
      const fresh = await this.api.conversation(id);
      this.upsertConversation(this.newest(fresh, before));
    });
  }

  private removeConversation(id: string): void {
    // Недогруженные файлы отправлять больше некуда
    for (const message of this.state.threads[id]?.messages ?? []) {
      if (message.id === null) this.cancel(message);
    }
    this.state.typing[id]?.forEach((userId) =>
      this.setTyping(id, userId, false),
    );
    const { [id]: _, ...threads } = this.state.threads;
    this.set({
      threads,
      conversations:
        this.state.conversations?.filter((c) => c.id !== id) ?? null,
    });
  }

  private applyRead(event: {
    conversationId: string;
    userId: string;
    messageId: number;
  }): void {
    this.patchConversation(event.conversationId, (conversation) => {
      if (event.userId !== this.userId) {
        // В группе читают по-разному: галочки ставит тот, кто ушёл дальше всех
        const peerLastReadId = Math.max(
          conversation.peerLastReadId,
          event.messageId,
        );
        return { ...conversation, peerLastReadId };
      }
      // Прочитали на другом своём устройстве
      const readAll = (conversation.lastMessage?.id ?? 0) <= event.messageId;
      return readAll ? { ...conversation, unreadCount: 0 } : conversation;
    });
  }

  private applyPresence(event: {
    userId: string;
    online: boolean;
    lastSeenAt: string | null;
  }): void {
    const { userId, online, lastSeenAt } = event;
    this.patchUser(userId, (user) => ({
      ...user,
      online,
      lastSeenAt: lastSeenAt ?? user.lastSeenAt,
    }));
    if (online) return;
    for (const id of Object.keys(this.state.typing)) {
      this.setTyping(id, userId, false);
    }
  }

  private applyProfile(user: User): void {
    if (user.id === this.userId) this.onProfile?.(user);
    const { displayName, avatarUrl } = user;
    this.patchUser(user.id, (known) => ({ ...known, displayName, avatarUrl }));
  }

  private applyGroup(update: GroupUpdate): void {
    const { conversationId, name, avatarUrl, ownerId, members } = update;
    this.patchConversation(conversationId, (conversation) => ({
      ...conversation,
      peer: { ...conversation.peer, displayName: name, avatarUrl },
      group: { ownerId, members },
    }));
  }

  private applyGroupReply({ id, peer, group }: Conversation): void {
    if (!group) return;
    this.applyGroup({
      conversationId: id,
      name: peer.displayName,
      avatarUrl: peer.avatarUrl,
      ...group,
    });
  }

  private applyTyping(event: {
    conversationId: string;
    userId: string;
    typing: boolean;
  }): void {
    if (event.userId !== this.userId)
      this.setTyping(event.conversationId, event.userId, event.typing);
  }

  // --- внутреннее ---

  private async loadLatest(id: string): Promise<void> {
    await this.guard(async () => {
      const before = this.state.threads[id]?.messages ?? [];
      const page = await this.api.history(id);
      missingFromPage(before, page).forEach((gone) => this.deleted.add(gone));
      const thread = this.state.threads[id];
      const next = applyLatestPage(thread, page);
      // Сообщение могло прийти по сокету, пока ответ с историей был в пути
      const last = this.conversation(id)?.lastMessage;
      this.setThread(id, {
        ...next,
        messages: mergeMessages(next.messages, last ? [last] : []),
      });
      if (this.activeId === id) this.markRead(id);
    });
  }

  private async deliver(pending: PendingMessage): Promise<void> {
    const { conversationId, clientId, text, draft } = pending;
    try {
      const attachmentId =
        pending.attachmentId ?? (draft && (await this.upload(pending, draft)));
      const reply = await this.socket
        .timeout(SEND_TIMEOUT_MS)
        .emitWithAck('message:send', {
          conversationId,
          clientId,
          text,
          attachmentId,
          replyToId: pending.replyTo?.id,
        });
      if (!reply.ok) throw new Error(translateError(reply.error));
      this.receive(reply.message);
      draft?.release();
    } catch (error) {
      // Если уже доставлено или отменено, помечать нечего
      this.patchPending(pending, { status: 'failed' });
      if (error instanceof ApiError && error.status === 401) this.fail(error);
    }
  }

  private async upload(
    pending: PendingMessage,
    draft: AttachmentDraft,
  ): Promise<string> {
    const abort = new AbortController();
    this.uploads.set(pending.clientId, abort);
    try {
      const send = () =>
        this.api.uploadAttachment(
          draft.file,
          draft.info,
          (progress) => this.patchPending(pending, { progress }),
          abort.signal,
        );
      // Сервер закрывает соединение после простоя, а Android ещё шлёт файл в него.
      // Такой обрыв лечит вторая попытка: она откроет новое соединение
      const { id } = await send().catch((error: unknown) => {
        const broken = error instanceof ApiError && error.status === 0;
        if (!broken || abort.signal.aborted) throw error;
        return send();
      });
      this.patchPending(pending, { attachmentId: id, progress: 1 });
      // Отменили в тот миг, когда загрузка закончилась
      if (abort.signal.aborted) throw new Error(t('Отправка отменена'));
      return id;
    } finally {
      this.uploads.delete(pending.clientId);
    }
  }

  private compose(
    conversationId: string,
    text: string,
    { draft, replyTo }: { draft?: AttachmentDraft; replyTo?: Quote },
  ): PendingMessage {
    return {
      id: null,
      status: 'sending',
      clientId: createId(),
      conversationId,
      senderId: this.userId,
      // Своё имя под сообщением не пишем
      senderName: '',
      text,
      attachment: draft
        ? { ...draft.info, size: draft.file.size, url: draft.previewUrl }
        : null,
      forwardedFrom: null,
      replyTo: replyTo ?? null,
      event: null,
      draft,
      createdAt: new Date().toISOString(),
    };
  }

  private isPending({ conversationId, clientId }: PendingMessage): boolean {
    return Boolean(
      this.state.threads[conversationId]?.messages.some(
        (m) => m.id === null && m.clientId === clientId,
      ),
    );
  }

  private patchPending(
    pending: PendingMessage,
    patch: Partial<PendingMessage>,
  ): void {
    const thread = this.state.threads[pending.conversationId];
    if (!thread || !this.isPending(pending)) return;
    this.setThread(pending.conversationId, {
      ...thread,
      messages: thread.messages.map((m) =>
        m.id === null && m.clientId === pending.clientId
          ? { ...m, ...patch }
          : m,
      ),
    });
  }

  private putInThread(message: PendingMessage): void {
    const thread = this.state.threads[message.conversationId] ?? emptyThread;
    this.setThread(message.conversationId, {
      ...thread,
      messages: [
        ...thread.messages.filter((m) => m.clientId !== message.clientId),
        message,
      ],
    });
  }

  private setTyping(id: string, userId: string, typing: boolean): void {
    const key = `${id}:${userId}`;
    clearTimeout(this.typingTimers.get(key));
    this.typingTimers.delete(key);
    if (typing) {
      // Если собеседник пропал, не показываем «печатает» вечно
      this.typingTimers.set(
        key,
        setTimeout(() => this.setTyping(id, userId, false), TYPING_EXPIRES_MS),
      );
    }
    const { [id]: current = [], ...others } = this.state.typing;
    if (current.includes(userId) === typing) return;
    const next = typing
      ? [...current, userId]
      : current.filter((item) => item !== userId);
    // Никто не печатает: ключа нет
    this.set({ typing: next.length ? { ...others, [id]: next } : others });
  }

  /**
   * Пока сервер отвечал, сокет мог принести сообщение новее: тогда верим ему.
   * @param before диалог, каким он был до запроса
   */
  private newest(fresh: Conversation, before?: Conversation): Conversation {
    const local = this.conversation(fresh.id);
    const last = local?.lastMessage;
    const arrived = last && last.id !== before?.lastMessage?.id;
    return arrived && last.id > (fresh.lastMessage?.id ?? 0) ? local : fresh;
  }

  private conversation(id: string): Conversation | undefined {
    return this.state.conversations?.find((c) => c.id === id);
  }

  /** Добавить или обновить диалог и поднять его наверх, если он самый свежий. */
  private upsertConversation(conversation: Conversation): void {
    const others = (this.state.conversations ?? []).filter(
      (c) => c.id !== conversation.id,
    );
    this.set({ conversations: [conversation, ...others].sort(byFreshness) });
  }

  private patchConversation(
    id: string,
    patch: (c: Conversation) => Conversation,
  ): void {
    const conversations = this.state.conversations;
    if (!conversations) return;
    this.set({
      conversations: conversations.map((c) => (c.id === id ? patch(c) : c)),
    });
  }

  /** Человек может быть и собеседником, и участником сразу нескольких групп. */
  private patchUser(userId: string, patch: (user: User) => User): void {
    const { conversations } = this.state;
    const next = conversations?.map((c) => {
      if (c.peer.id === userId && !c.saved)
        return { ...c, peer: patch(c.peer) };
      if (!c.group?.members.some(({ id }) => id === userId)) return c;
      const members = c.group.members.map((member) =>
        member.id === userId ? patch(member) : member,
      );
      return { ...c, group: { ...c.group, members } };
    });
    if (next?.some((c, index) => c !== conversations![index])) {
      this.set({ conversations: next });
    }
  }

  private setThread(id: string, thread: Thread): void {
    const messages = thread.messages
      .filter((m) => m.id === null || !this.deleted.has(m.id))
      .map((m) =>
        m.replyTo && this.deleted.has(m.replyTo.id)
          ? { ...m, replyTo: null }
          : m,
      );
    this.set({
      threads: { ...this.state.threads, [id]: { ...thread, messages } },
    });
  }

  private async guard(action: () => Promise<void>): Promise<void> {
    try {
      await action();
    } catch (error) {
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    if (error instanceof ApiError && error.status === 401) {
      this.onUnauthorized();
      return;
    }
    this.set({
      error: error instanceof Error ? error.message : t('Что-то пошло не так'),
    });
  }

  private set(patch: Partial<ChatState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}

const noAnswer = (): never => {
  throw new Error(t('Сервер не отвечает. Проверьте подключение'));
};

const emptyThread: Thread = {
  messages: [],
  hasMore: false,
  loadingOlder: false,
};

/** Пустой диалог без сообщений стоит первым: его только что открыли. */
const byFreshness = (a: Conversation, b: Conversation) =>
  (b.lastMessage?.id ?? Infinity) - (a.lastMessage?.id ?? Infinity) || 0;

/**
 * Сливает подтверждённые сообщения с тем, что уже на экране: без дублей,
 * по порядку id, а ещё не отправленные остаются внизу.
 */
export function mergeMessages(
  current: ThreadMessage[],
  incoming: Message[],
): ThreadMessage[] {
  const confirmed = new Map<number, Message>();
  for (const message of [...current, ...incoming]) {
    if (message.id !== null) confirmed.set(message.id, message);
  }
  const deliveredIds = new Set([...confirmed.values()].map((m) => m.clientId));
  return [
    ...[...confirmed.values()].sort((a, b) => a.id - b.id),
    ...current.filter((m) => m.id === null && !deliveredIds.has(m.clientId)),
  ];
}

/**
 * Что удалили, пока не было связи: сообщения были на экране, а в свежей
 * странице на их месте пусто. О более старых страница ничего не говорит.
 */
export function missingFromPage(
  before: ThreadMessage[],
  page: HistoryPage,
): number[] {
  const present = new Set(page.messages.map((m) => m.id));
  const start = page.hasMore ? (page.messages[0]?.id ?? 0) : 0;
  return before
    .map((m) => m.id)
    .filter((id) => id !== null && id >= start && !present.has(id)) as number[];
}

/**
 * Накладывает свежую страницу истории. Если за время обрыва пришло больше
 * сообщений, чем помещается на страницу, между старым и новым осталась бы
 * дыра, поэтому старое отбрасываем: его можно долистать заново.
 */
export function applyLatestPage(
  thread: Thread | undefined,
  page: HistoryPage,
): Thread {
  const current = thread?.messages ?? [];
  const pageStart = page.messages[0]?.id ?? 0;
  const newestKnown = current.findLast((m) => m.id !== null)?.id ?? null;
  const contiguous =
    newestKnown !== null && (newestKnown >= pageStart || !page.hasMore);

  if (thread && contiguous) {
    const oldestKnown = current.find((m) => m.id !== null)!.id!;
    return {
      messages: mergeMessages(current, page.messages),
      hasMore: oldestKnown < pageStart ? thread.hasMore : page.hasMore,
      loadingOlder: thread.loadingOlder,
    };
  }
  const pending = current.filter((m) => m.id === null);
  return {
    messages: mergeMessages(pending, page.messages),
    hasMore: page.hasMore,
    loadingOlder: false,
  };
}

/** uuid v4. В Hermes и на http-страницах нет crypto.randomUUID. */
function createId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}
