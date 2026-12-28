import type { Request, Response } from 'express';

const COOKIE = 'chat_files';
const PATTERN = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`);
const PATH = '/api/attachments';

/**
 * Теги <img> и <video> не умеют слать токен в заголовке, поэтому для файлов
 * браузер хранит его ещё и в cookie. Скрипты страницы её не видят,
 * а уходит она только на адреса вложений.
 */
export function setFileCookie(
  request: Request,
  response: Response,
  { token, expiresAt }: { token: string; expiresAt: Date },
): void {
  response.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.secure,
    path: PATH,
    expires: expiresAt,
  });
}

export const clearFileCookie = (response: Response) =>
  response.clearCookie(COOKIE, { path: PATH });

export const readFileCookie = (request: Request): string | undefined =>
  PATTERN.exec(request.headers.cookie ?? '')?.[1];
