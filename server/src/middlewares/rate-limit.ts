import { rateLimit } from 'express-rate-limit';
import { tooMany } from '../utils/http-error.js';

/** Не больше 20 попыток в минуту с одного адреса. У каждого пути свой счёт. */
export const limitAttempts = () =>
  rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) =>
      next(tooMany('Слишком много попыток. Подождите минуту')),
  });
