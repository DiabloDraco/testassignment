import { Op } from 'sequelize';
import { Message, User } from '../models/index.js';
import type { AttachmentView } from '../schemas/attachments.schema.js';
import type { GroupEvent } from './group-event.js';

/** Сообщение, на которое ответили. Длинный текст обрезан. */
export interface QuoteView {
  id: number;
  senderId: string;
  senderName: string;
  text: string;
  attachment: AttachmentView | null;
}

export interface MessageView {
  id: number;
  conversationId: string;
  senderId: string;
  /** В группе автор мог уже выйти, и среди участников его нет */
  senderName: string;
  clientId: string;
  text: string;
  attachment: AttachmentView | null;
  /** Имя первого автора, если сообщение переслано */
  forwardedFrom: string | null;
  /** null и тогда, когда исходное сообщение удалили */
  replyTo: QuoteView | null;
  /** Не сообщение, а запись о том, что случилось с группой */
  event: GroupEvent | null;
  createdAt: string;
}

const QUOTE_LENGTH = 200;

/** Условие: человек не удалил сообщение у себя */
export const visibleTo = (userId: string) => ({
  [Op.not]: { hiddenFor: { [Op.contains]: [userId] } },
});

/** Каждый раз новый объект: Sequelize дописывает в него своё */
const sender = () => ({
  model: User,
  as: 'sender',
  attributes: ['id', 'displayName'],
});

/**
 * Автор и цитата. Цитату берём из самого исходного сообщения, поэтому после
 * удаления её не видно.
 */
export const withDetails = (userId: string) => [
  sender(),
  {
    model: Message,
    as: 'replyTo',
    required: false,
    where: visibleTo(userId),
    include: [sender()],
  },
];

const toQuote = (source: Message): QuoteView => ({
  id: Number(source.id),
  senderId: source.senderId,
  senderName: source.sender?.displayName ?? '',
  text: Array.from(source.text).slice(0, QUOTE_LENGTH).join(''),
  attachment: source.attachment,
});

export const toMessage = (message: Message): MessageView => ({
  id: Number(message.id),
  conversationId: message.conversationId,
  senderId: message.senderId,
  senderName: message.sender?.displayName ?? '',
  clientId: message.clientId,
  text: message.text,
  attachment: message.attachment,
  forwardedFrom: message.forwardedFrom,
  replyTo: message.replyTo ? toQuote(message.replyTo) : null,
  event: message.event ?? null,
  createdAt: message.createdAt.toISOString(),
});
