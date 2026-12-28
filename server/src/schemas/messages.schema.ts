import { z } from 'zod';
import { hasLength, optional, uuid } from '../utils/validate.js';

export const MAX_MESSAGE_LENGTH = 4000;

export const messageId = z.number().int().min(1);

export const sendSchema = z.object({
  conversationId: uuid,
  /** id, который придумал клиент: по нему сервер узнаёт повторную отправку */
  clientId: uuid,
  text: z
    .string()
    .trim()
    .refine(
      hasLength(0, MAX_MESSAGE_LENGTH),
      `Сообщение: до ${MAX_MESSAGE_LENGTH} символов`,
    ),
  /** Заранее загруженный файл. С ним текст может быть пустым */
  attachmentId: optional(uuid),
  /** На какое сообщение этого же диалога отвечают */
  replyToId: optional(messageId),
});

export const forwardSchema = z.object({
  messageId,
  /** Куда переслать. Не указан: в «Избранное» */
  conversationId: optional(uuid),
  /** Как в sendSchema: повтор запроса не создаст вторую копию */
  clientId: uuid,
});

export const deleteSchema = z.object({
  messageId,
  /** false: только у себя */
  forEveryone: z.boolean(),
});

export type SendMessageDto = z.output<typeof sendSchema>;
export type ForwardMessageDto = z.output<typeof forwardSchema>;
export type DeleteMessageDto = z.output<typeof deleteSchema>;
