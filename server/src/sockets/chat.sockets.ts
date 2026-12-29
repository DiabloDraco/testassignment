import type { Server as HttpServer } from 'node:http';
import { type DefaultEventsMap, Server } from 'socket.io';
import type { z } from 'zod';
import type { SessionsService } from '../services/sessions.service.js';
import type { FoldersService } from '../services/folders.service.js';
import { HttpError } from '../utils/http-error.js';
import { parse } from '../utils/validate.js';
import { logger } from '../utils/logger.js';
import type { PresenceService } from '../services/presence.service.js';
import type { UsersService } from '../services/users.service.js';
import type { ConversationsService } from '../services/conversations.service.js';
import type { GroupsService } from '../services/groups.service.js';
import type { MessagesService } from '../services/messages.service.js';
import {
  clearSchema,
  readSchema,
  typingSchema,
} from '../schemas/conversations.schema.js';
import {
  deleteSchema,
  forwardSchema,
  sendSchema,
} from '../schemas/messages.schema.js';
import type { ServerEvents } from './events.js';

type Io = Server<
  DefaultEventsMap,
  ServerEvents,
  DefaultEventsMap,
  { userId: string; sessionId: string }
>;
type ChatSocket = Parameters<Parameters<Io['use']>[0]>[0];

interface Services {
  conversations: ConversationsService;
  groups: GroupsService;
  messages: MessagesService;
  users: UsersService;
  folders: FoldersService;
  presence: PresenceService;
  sessions: SessionsService;
}

const roomOf = (userId: string) => `user:${userId}`;
const sessionRoom = (id: string) => `session:${id}`;

/** Всё живое: сообщения, прочтение, «печатает…», кто в сети. */
export class ChatSockets {
  private readonly io: Io;
  private stopping = false;

  constructor(
    http: HttpServer,
    origins: string[],
    private readonly services: Services,
  ) {
    const { users, groups, folders, sessions } = services;
    this.io = new Server(http, {
      cors: { origin: origins },
      maxHttpBufferSize: 64 * 1024,
    });
    // Без годного токена соединение не открывается вовсе
    this.io.use((socket, next) => {
      sessions.verify(socket.handshake.auth.token).then(
        (session) => {
          if (!session) return next(new Error('unauthorized'));
          socket.data.userId = session.userId;
          socket.data.sessionId = session.id;
          next();
        },
        (error) => {
          logger.error(error);
          next(new Error('Ошибка сервера'));
        },
      );
    });
    this.io.on('connection', (socket) => this.connect(socket));

    sessions.events.on('closed', (id) =>
      this.io.in(sessionRoom(id)).disconnectSockets(true),
    );
    users.events.on('updated', (user) => this.io.emit('user:updated', user));
    groups.events.on('message', (recipients, message) =>
      this.io.to(recipients.map(roomOf)).emit('message:new', message),
    );
    groups.events.on('updated', (recipients, group) =>
      this.io.to(recipients.map(roomOf)).emit('group:updated', group),
    );
    groups.events.on('closed', (recipients, conversationId) =>
      this.io
        .to(recipients.map(roomOf))
        .emit('conversation:deleted', { conversationId }),
    );
    // Папки личные: обновляем только другие устройства того же человека
    folders.events.on('changed', (userId, list) =>
      this.io.to(roomOf(userId)).emit('folders', list),
    );
  }

  /** Закрывает и сокеты, и сам HTTP-сервер. */
  async close(): Promise<void> {
    this.stopping = true;
    const { users, presence } = this.services;
    await users.touchLastSeen(...presence.onlineIds());
    await this.io.close();
  }

  private connect(socket: ChatSocket): void {
    const { conversations, messages, presence } = this.services;
    const { userId } = socket.data;

    this.handle(socket, 'message:send', sendSchema, async (dto) =>
      this.deliver(await messages.saveMessage(userId, dto)),
    );

    this.handle(socket, 'message:forward', forwardSchema, async (dto) =>
      this.deliver(await messages.forwardMessage(userId, dto)),
    );

    this.handle(socket, 'message:delete', deleteSchema, async (dto) => {
      const { conversationId, recipients } = await messages.deleteMessage(
        userId,
        dto,
      );
      this.io.to(recipients.map(roomOf)).emit('message:deleted', {
        conversationId,
        messageId: dto.messageId,
      });
    });

    this.handle(socket, 'conversation:delete', clearSchema, async (dto) => {
      const { conversationId } = dto;
      const { recipients } = await conversations.clearConversation(userId, dto);
      this.io
        .to(recipients.map(roomOf))
        .emit('conversation:deleted', { conversationId });
    });

    this.handle(socket, 'message:read', readSchema, async (dto) => {
      const { conversationId, messageId } = dto;
      const { lastReadId, recipients } = await conversations.markRead(
        userId,
        conversationId,
        messageId,
      );
      this.io.to(recipients.map(roomOf)).emit('message:read', {
        conversationId,
        userId,
        messageId: lastReadId,
      });
    });

    this.handle(socket, 'typing', typingSchema, async (dto) => {
      const { conversationId, typing } = dto;
      const recipients = await conversations.participantIds(
        userId,
        conversationId,
      );
      const others = recipients.filter((id) => id !== userId);
      // В «Избранном» никого больше нет, а to([]) разослал бы событие всем
      if (others.length === 0) return;
      this.io
        .to(others.map(roomOf))
        .emit('typing', { conversationId, userId, typing });
    });

    socket.on('disconnect', () => {
      this.disconnect(socket).catch((error) => logger.error(error));
    });

    // Своя комната у каждого пользователя: события приходят на все его устройства
    void socket.join([roomOf(userId), sessionRoom(socket.data.sessionId)]);
    if (presence.add(userId, socket.id)) {
      this.io.emit('presence', { userId, online: true, lastSeenAt: null });
    }
  }

  private async disconnect(socket: ChatSocket): Promise<void> {
    const { users, presence } = this.services;
    const { userId } = socket.data;
    if (!presence.remove(userId, socket.id) || this.stopping) return;
    const lastSeenAt = await users.touchLastSeen(userId);
    // Пока писали в базу, человек мог вернуться (например, обновил страницу)
    if (presence.isOnline(userId)) return;
    this.io.emit('presence', {
      userId,
      online: false,
      lastSeenAt: lastSeenAt.toISOString(),
    });
  }

  private deliver({
    message,
    recipients,
    created,
  }: Awaited<ReturnType<MessagesService['saveMessage']>>) {
    if (created)
      this.io.to(recipients.map(roomOf)).emit('message:new', message);
    return { message };
  }

  /**
   * Проверяет данные события и отвечает в ack-колбэк: `{ ok: true, … }`
   * или `{ ok: false, error }`, чтобы клиент знал, какой запрос не удался.
   */
  private handle<T extends z.ZodType>(
    socket: ChatSocket,
    event: string,
    schema: T,
    run: (dto: z.output<T>) => Promise<object | void>,
  ): void {
    socket.on(event, async (...args: unknown[]) => {
      const last = args.at(-1);
      const reply = (answer: object) => {
        if (typeof last === 'function') last(answer);
      };
      try {
        const data = typeof args[0] === 'function' ? undefined : args[0];
        reply({ ok: true, ...(await run(parse(schema, data))) });
      } catch (error) {
        const expected = error instanceof HttpError;
        if (!expected) logger.error(error);
        reply({
          ok: false,
          error: expected ? error.message : 'Ошибка сервера',
        });
      }
    });
  }
}
