import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';

const COOKIE = 'chat_browser';
const PATTERN = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f-]{36})(?:;|$)`);
const DAY_MS = 24 * 60 * 60 * 1000;

/** Метка браузера. Скрипты страницы её не видят, а о человеке она не говорит. */
export function browserId(request: Request, response: Response): string {
  const id = PATTERN.exec(request.headers.cookie ?? '')?.[1] ?? randomUUID();
  response.cookie(COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.secure,
    path: '/api/auth',
    maxAge: DAY_MS,
  });
  return id;
}
