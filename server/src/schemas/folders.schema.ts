import { z } from 'zod';
import { hasLength, uuid } from '../utils/validate.js';

export const folderSchema = z.object({
  name: z
    .string('Введите название папки')
    .trim()
    .refine(hasLength(1, 24), 'Название папки: от 1 до 24 символов'),
  conversationIds: z.array(uuid).max(500),
});

export type SaveFolderDto = z.output<typeof folderSchema>;
