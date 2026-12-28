import type { Request } from 'express';
import { z } from 'zod';
import { badRequest } from './http-error.js';

/** Проверяет данные клиента. Лишние поля отбрасывает. */
export function parse<T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.output<T> {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  throw badRequest(result.error.issues.map(({ message }) => message));
}

export const uuid = z.uuid();

export const idParam = (request: Request): string =>
  parse(uuid, request.params.id);

/** Поле можно не присылать, а null значит то же самое */
export const optional = <T extends z.ZodType>(schema: T) =>
  schema
    .nullish()
    .transform((value) => value ?? undefined)
    .optional();

/** Длину считаем в символах, как PostgreSQL: эмодзи не должен идти за два */
export const hasLength = (min: number, max: number) => (value: string) => {
  const { length } = Array.from(value);
  return length >= min && length <= max;
};
