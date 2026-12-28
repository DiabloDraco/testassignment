import { type RequestHandler, Router } from 'express';
import type { ConversationsController } from '../controllers/conversations.controller.js';

export function conversationsRouter(
  conversations: ConversationsController,
  signedIn: RequestHandler,
): Router {
  const router = Router();
  router.use(signedIn);
  router.get('/', conversations.list);
  router.post('/', conversations.open);
  router.get('/:id', conversations.get);
  router.get('/:id/messages', conversations.history);
  return router;
}
