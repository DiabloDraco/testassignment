import { z } from 'zod';
import { messageId } from './messages.schema.js';
import { optional, uuid } from '../utils/validate.js';

export const openConversationSchema = z.object({ userId: uuid });

export const historySchema = z.object({
  /** Вернуть сообщения старше этого id */
  before: optional(z.coerce.number().int().min(1)),
  limit: z.coerce.number().int().min(1).max(100).default(40),
  /** Только сообщения с такими вложениями: для профиля собеседника */
  attachments: optional(z.enum(['media', 'files', 'voice'])),
});

export const clearSchema = z.object({
  conversationId: uuid,
  /** false: только у себя */
  forEveryone: z.boolean(),
});

export const readSchema = z.object({ conversationId: uuid, messageId });

export const typingSchema = z.object({
  conversationId: uuid,
  typing: z.boolean(),
});

export type HistoryDto = z.output<typeof historySchema>;
export type ClearConversationDto = z.output<typeof clearSchema>;
