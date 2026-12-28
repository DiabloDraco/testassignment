import type { Request, RequestHandler, Response } from 'express';
import { currentSession, currentUser } from '../middlewares/require-auth.js';
import {
  confirmSchema,
  loginSchema,
  registerSchema,
  resendSchema,
} from '../schemas/auth.schema.js';
import type { AuthService, SignedIn } from '../services/auth.service.js';
import type { Requester } from '../services/code-limiter.service.js';
import type { RegistrationService } from '../services/registration.service.js';
import { browserId } from '../utils/browser-id.js';
import { clearFileCookie, setFileCookie } from '../utils/file-cookie.js';
import { parse } from '../utils/validate.js';

const requester = (request: Request, response: Response): Requester => ({
  ip: request.ip,
  browser: browserId(request, response),
});

/** Ответ на удачный вход. */
function enter(
  request: Request,
  response: Response,
  { session, user }: SignedIn,
) {
  setFileCookie(request, response, session);
  return { token: session.token, user };
}

export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly registration: RegistrationService,
  ) {}

  /** Анкета. Аккаунта ещё нет: сначала нужен код из письма. */
  register: RequestHandler = async (request, response) => {
    const dto = parse(registerSchema, request.body);
    const from = requester(request, response);
    response.status(202).json(await this.registration.start(dto, from));
  };

  resend: RequestHandler = async (request, response) => {
    const dto = parse(resendSchema, request.body);
    const from = requester(request, response);
    response.status(202).json(await this.registration.resend(dto, from));
  };

  confirm: RequestHandler = async (request, response) => {
    const dto = parse(confirmSchema, request.body);
    const user = await this.registration.confirm(dto);
    const signedIn = await this.auth.openSession(user);
    response.status(201).json(enter(request, response, signedIn));
  };

  login: RequestHandler = async (request, response) => {
    const signedIn = await this.auth.login(parse(loginSchema, request.body));
    response.json(enter(request, response, signedIn));
  };

  logout: RequestHandler = async (_request, response) => {
    await this.auth.logout(currentSession(response).id);
    clearFileCookie(response);
    response.status(204).end();
  };

  me: RequestHandler = async (request, response) => {
    // Cookie могли стереть, а вход ещё жив: без неё не откроются файлы
    setFileCookie(request, response, currentSession(response));
    response.json(await this.auth.me(currentUser(response)));
  };
}
