import { z } from 'zod';
import { hasLength, optional } from '../utils/validate.js';

export const searchSchema = z.object({
  search: optional(z.string().trim().refine(hasLength(0, 48))),
});

export const profileSchema = z.object({
  displayName: z
    .string('Введите имя')
    .trim()
    .refine(hasLength(1, 48), 'Имя: от 1 до 48 символов'),
});
