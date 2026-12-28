export interface User {
  id: string;
  username: string;
  displayName: string;
  /** Путь к фото на сервере. null, если фото нет */
  avatarUrl: string | null;
  online: boolean;
  lastSeenAt: string | null;
}

export interface Session {
  token: string;
  user: User;
}

export type AttachmentKind = 'image' | 'video' | 'voice' | 'circle' | 'file';

export interface AttachmentInfo {
  kind: AttachmentKind;
  name: string;
  type: string;
  width?: number;
  height?: number;
  /** Длительность в секундах */
  duration?: number;
  /** Громкость голосового по времени, от 0 до 100 */
  waveform?: number[];
}

export interface Attachment extends AttachmentInfo {
  size: number;
  /** Путь на сервере, а пока файл не отправлен, локальный адрес */
  url: string;
}

/** Файл, выбранный для отправки. */
export interface AttachmentDraft {
  info: AttachmentInfo;
  file: Blob;
  /** Локальный адрес, чтобы показать файл до загрузки */
  previewUrl: string;
  /** Клиент вызовет, когда previewUrl станет не нужен */
  release: () => void;
}

/** Сообщение, на которое ответили. */
export type Quote = Pick<Message, 'id' | 'senderId' | 'text' | 'attachment'>;

export interface Message {
  id: number;
  conversationId: string;
  senderId: string;
  clientId: string;
  text: string;
  attachment: Attachment | null;
  /** Имя первого автора, если сообщение переслано */
  forwardedFrom: string | null;
  /** null и тогда, когда исходное сообщение удалили */
  replyTo: Quote | null;
  createdAt: string;
}

/** Сообщение, которое ещё не подтвердил сервер: id у него пока нет. */
export interface PendingMessage extends Omit<Message, 'id'> {
  id: null;
  status: 'sending' | 'failed';
  draft?: AttachmentDraft;
  /** Файл уже на сервере: при повторе заново не загружаем */
  attachmentId?: string;
  /** Доля загруженного, от 0 до 1 */
  progress?: number;
}

export type ThreadMessage = Message | PendingMessage;

export interface Conversation {
  id: string;
  /** «Избранное»: диалог с самим собой */
  saved: boolean;
  peer: User;
  lastMessage: Message | null;
  unreadCount: number;
  peerLastReadId: number;
}

/** Личная папка: диалог может лежать сразу в нескольких. */
export interface Folder {
  id: string;
  name: string;
  conversationIds: string[];
}

export type FolderDraft = Omit<Folder, 'id'>;

/** Вкладки в профиле: фото и видео, файлы, голосовые и кружки. */
export type AttachmentGroup = 'media' | 'files' | 'voice';

export interface HistoryPage {
  messages: Message[];
  hasMore: boolean;
}

export interface Registration {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

/** Анкета принята, ждём код из письма. */
export interface PendingRegistration {
  id: string;
  email: string;
  /** false: почта на сервере не настроена, код напечатан в его журнале */
  mailed: boolean;
  /** Через сколько секунд можно попросить новый код */
  retryAfter: number;
}
