import { z } from 'zod';
import { hasLength, uuid } from '../utils/validate.js';

export const MAX_GROUP_MEMBERS = 200;

const tooManyMembers = `В группе может быть не больше ${MAX_GROUP_MEMBERS} участников`;

const name = z
  .string('Введите название группы')
  .trim()
  .refine(hasLength(1, 64), 'Название группы: от 1 до 64 символов');

const userIds = z
  .array(uuid, 'Выберите участников')
  .min(1, 'Выберите участников')
  .max(MAX_GROUP_MEMBERS, tooManyMembers);

/** Создателя в userIds указывать не нужно */
export const createGroupSchema = z.object({ name, userIds });
export const renameGroupSchema = z.object({ name });
export const addMembersSchema = z.object({ userIds });

export type CreateGroupDto = z.output<typeof createGroupSchema>;
