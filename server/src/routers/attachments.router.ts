import { type RequestHandler, Router } from 'express';
import type { AttachmentsController } from '../controllers/attachments.controller.js';

export function attachmentsRouter(
  attachments: AttachmentsController,
  signedIn: RequestHandler,
  signedInForFiles: RequestHandler,
): Router {
  const router = Router();
  // Тип application/octet-stream, чтобы файл не начали разбирать как JSON
  router.post('/', signedIn, attachments.upload);
  // Теги <img> и <video> не умеют слать токен в заголовке, для них есть cookie
  router.get('/:id', signedInForFiles, attachments.download);
  return router;
}
