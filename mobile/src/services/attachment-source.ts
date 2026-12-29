import type { Attachment } from '@chat/shared';
import type { StoredSession } from './session-storage';

export interface Source {
  uri: string;
  headers?: Record<string, string>;
}

type Access = Pick<StoredSession, 'serverUrl' | 'token'>;

let access: Access | null = null;

/** Вызывает стор сессии при каждом входе и выходе. */
export const setFileAccess = (next: Access | null) => {
  access = next;
};

/**
 * Откуда брать файл. Пока он не отправлен, это файл на телефоне, потом путь
 * на сервере: его отдают только участникам диалога, поэтому нужен токен.
 */
export function attachmentSource({ url }: Pick<Attachment, 'url'>): Source {
  // Токен уходит только на свой сервер и только по пути, который он сам прислал
  if (!access || !url.startsWith('/')) return { uri: url };
  return {
    uri: `${access.serverUrl}${url}`,
    headers: { Authorization: `Bearer ${access.token}` },
  };
}

/** Фото профиля видно всем, токен ему не нужен. */
export const avatarUri = (path: string) => `${access?.serverUrl ?? ''}${path}`;
