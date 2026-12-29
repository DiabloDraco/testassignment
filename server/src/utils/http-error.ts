/** Ошибка, текст которой можно показать человеку. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    /** Несколько текстов, если не прошли проверку сразу несколько полей */
    readonly detail: string | string[],
  ) {
    super(Array.isArray(detail) ? detail[0] : detail);
  }
}

export const badRequest = (message: string | string[]) =>
  new HttpError(400, message);
export const unauthorized = (message: string) => new HttpError(401, message);
export const forbidden = (message: string) => new HttpError(403, message);
export const notFound = (message: string) => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
export const tooLarge = (message: string) => new HttpError(413, message);
export const tooMany = (message: string) => new HttpError(429, message);
export const unavailable = (message: string) => new HttpError(503, message);
