import { pipeline } from 'node:stream/promises';
import type { Request, RequestHandler } from 'express';
import { currentUser } from '../middlewares/require-auth.js';
import {
  attachmentSchema,
  type AttachmentView,
} from '../schemas/attachments.schema.js';
import {
  type AttachmentsService,
  fileTooLarge,
  MAX_ATTACHMENT_BYTES,
} from '../services/attachments.service.js';
import { badRequest, notFound } from '../utils/http-error.js';
import { idParam, parse } from '../utils/validate.js';

export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  /** Тело: сам файл. Описание: JSON в заголовке X-Attachment. */
  upload: RequestHandler = async (request, response) => {
    if (!request.is('application/octet-stream')) {
      throw badRequest('Нужен тип application/octet-stream');
    }
    if (Number(request.headers['content-length']) > MAX_ATTACHMENT_BYTES) {
      throw fileTooLarge();
    }
    const info = parse(attachmentSchema, readInfo(request.get('x-attachment')));
    response
      .status(201)
      .json(await this.attachments.save(currentUser(response), info, request));
  };

  download: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const view = await this.attachments.findFor(currentUser(response), id);
    const { kind, name, type } = view;
    const { offset, size, tag } = readPart(request, view);
    const etag = `"${id}${tag}"`;
    response.set({
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Accept-Ranges': 'bytes',
      // Файл не меняется, но право на него браузер каждый раз спрашивает заново
      'Cache-Control': 'private, no-cache',
      ETag: etag,
    });
    if (kind === 'file' || request.query.download !== undefined) {
      response.set(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeFileName(name)}`,
      );
    }
    if (request.fresh) {
      response.status(304).end();
      return;
    }

    // Без отрезков видео нельзя перемотать
    const range = readRange(request, etag, size);
    if (range === 'invalid') {
      response.status(416).set('Content-Range', `bytes */${size}`).end();
      return;
    }
    const { start, end } = range ?? { start: 0, end: size - 1 };
    if (range) {
      response
        .status(206)
        .set('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    response.set('Content-Length', String(end - start + 1));
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    try {
      await pipeline(
        this.attachments.read(id, view.size, offset + start, offset + end),
        response,
      );
    } catch (error) {
      // Человек закрыл страницу или перемотал видео: это не ошибка
      const { code } = error as NodeJS.ErrnoException;
      if (code !== 'ERR_STREAM_PREMATURE_CLOSE') throw error;
    }
  };
}

/** Какое из видео кружка просят. Без номера: весь файл. */
function readPart(
  { query }: Request,
  { size, parts }: AttachmentView,
): { offset: number; size: number; tag: string } {
  if (query.part === undefined) return { offset: 0, size, tag: '' };
  const index = Number(query.part);
  const part = parts?.[index];
  if (!parts || !part) throw notFound('Файл не найден');
  const offset = parts
    .slice(0, index)
    .reduce((sum, previous) => sum + previous.size, 0);
  return { offset, size: part.size, tag: `-${index}` };
}

/** Какой отрезок просят. null: весь файл. */
function readRange(
  request: Request,
  etag: string,
  size: number,
): { start: number; end: number } | 'invalid' | null {
  const condition = request.headers['if-range'];
  if (condition && condition !== etag) return null;
  const ranges = request.range(size, { combine: true });
  if (ranges === -1) return 'invalid';
  if (!Array.isArray(ranges) || ranges.type !== 'bytes') return null;
  // Несколько отрезков сразу браузеры не просят: отдадим файл целиком
  return ranges.length === 1 ? ranges[0] : null;
}

function readInfo(header: string | undefined): unknown {
  try {
    const info: unknown = JSON.parse(decodeURIComponent(header ?? ''));
    if (info && typeof info === 'object') return info;
  } catch {
    // Ниже ответим той же ошибкой, что и на пустой заголовок
  }
  throw badRequest('Нет описания файла');
}

const encodeFileName = (name: string) =>
  encodeURIComponent(name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
