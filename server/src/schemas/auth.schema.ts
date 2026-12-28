import { z } from 'zod';
import { hasLength, optional, uuid } from '../utils/validate.js';
import { LETTER_LANGUAGES } from '../utils/code-letter.js';

const name = (message: string) => z.string(message).trim().toLowerCase();

export const loginSchema = z.object({
  username: name('Введите логин'),
  password: z
    .string('Введите пароль')
    .refine(hasLength(1, 128), 'Введите пароль'),
});

/** На каком языке прислать письмо */
const language = optional(z.enum(LETTER_LANGUAGES));

export const registerSchema = z.object({
  email: name('Введите настоящий email').pipe(
    z.email('Введите настоящий email').max(254, 'Введите настоящий email'),
  ),
  username: name('Введите логин').regex(
    /^[a-z0-9_]{3,24}$/,
    'Логин: от 3 до 24 символов, латинские буквы, цифры и _',
  ),
  displayName: z
    .string('Введите имя')
    .trim()
    .refine(hasLength(1, 48), 'Имя: от 1 до 48 символов'),
  password: z
    .string('Введите пароль')
    .refine(hasLength(8, 128), 'Пароль: не короче 8 символов'),
  language,
});

export const resendSchema = z.object({ id: uuid, language });

export const confirmSchema = z.object({
  id: uuid,
  code: z
    .string('Код состоит из 6 цифр')
    .trim()
    .regex(/^\d{6}$/, 'Код состоит из 6 цифр'),
});

export type LoginDto = z.output<typeof loginSchema>;
export type RegisterDto = z.output<typeof registerSchema>;
export type ResendDto = z.output<typeof resendSchema>;
export type ConfirmDto = z.output<typeof confirmSchema>;
