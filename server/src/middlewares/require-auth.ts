import type { Request, RequestHandler, Response } from 'express';
import type {
  ActiveSession,
  SessionsService,
} from '../services/sessions.service.js';
import { readFileCookie } from '../utils/file-cookie.js';
import { unauthorized } from '../utils/http-error.js';

const readHeader = (request: Request): string | undefined => {
  const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
  return scheme === 'Bearer' ? token : undefined;
};

const requireToken =
  (
    sessions: SessionsService,
    read: (request: Request) => string | undefined,
  ): RequestHandler =>
  async (request, response, next) => {
    const session = await sessions.verify(read(request));
    if (!session) throw unauthorized('Нужно войти заново');
    response.locals.session = session;
    next();
  };

/** Пускает дальше только с годным токеном. */
export const requireAuth = (sessions: SessionsService) =>
  requireToken(sessions, readHeader);

/** То же для скачивания файлов: токен может прийти и в cookie. */
export const requireFileAuth = (sessions: SessionsService) =>
  requireToken(
    sessions,
    (request) => readHeader(request) ?? readFileCookie(request),
  );

/** С какого входа пришёл запрос. Работает только после requireAuth. */
export const currentSession = (response: Response): ActiveSession =>
  response.locals.session as ActiveSession;

/** Кто прислал запрос. Работает только после requireAuth. */
export const currentUser = (response: Response): string =>
  currentSession(response).userId;
