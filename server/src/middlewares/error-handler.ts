import { STATUS_CODES } from 'node:http';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError, notFound } from '../utils/http-error.js';
import { logger } from '../utils/logger.js';

export const unknownRoute: RequestHandler = (request) => {
  throw notFound(`Cannot ${request.method} ${request.path}`);
};

/** Последний обработчик: любую ошибку превращает в JSON одного вида. */
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) return next(error);
  const { status, message } = describe(error);
  if (status >= 500 && !(error instanceof HttpError)) logger.error(error);
  response
    .status(status)
    .json({ statusCode: status, message, error: STATUS_CODES[status] });
};

function describe(error: unknown): {
  status: number;
  message: string | string[];
} {
  if (error instanceof HttpError) {
    return { status: error.status, message: error.detail };
  }
  // Разбор тела сам помечает ошибки клиента: кривой JSON, слишком большое тело
  const { status, expose, message } = error as {
    status?: number;
    expose?: boolean;
    message: string;
  };
  return status && expose
    ? { status, message }
    : { status: 500, message: 'Internal server error' };
}
