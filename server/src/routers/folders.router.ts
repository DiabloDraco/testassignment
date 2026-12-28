import { type RequestHandler, Router } from 'express';
import type { FoldersController } from '../controllers/folders.controller.js';

export function foldersRouter(
  folders: FoldersController,
  signedIn: RequestHandler,
): Router {
  const router = Router();
  router.use(signedIn);
  router.get('/', folders.list);
  router.post('/', folders.create);
  router.put('/:id', folders.update);
  router.delete('/:id', folders.remove);
  return router;
}
