import { type RequestHandler, Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.js';
import type { UsersController } from '../controllers/users.controller.js';
import type { ConversationsController } from '../controllers/conversations.controller.js';
import type { FoldersController } from '../controllers/folders.controller.js';
import type { AttachmentsController } from '../controllers/attachments.controller.js';
import { authRouter } from './auth.router.js';
import { usersRouter } from './users.router.js';
import { avatarsRouter } from './avatars.router.js';
import { conversationsRouter } from './conversations.router.js';
import { foldersRouter } from './folders.router.js';
import { attachmentsRouter } from './attachments.router.js';

export interface Controllers {
  auth: AuthController;
  users: UsersController;
  conversations: ConversationsController;
  folders: FoldersController;
  attachments: AttachmentsController;
}

/** Все пути API. */
export function apiRouter(
  controllers: Controllers,
  signedIn: RequestHandler,
  signedInForFiles: RequestHandler,
): Router {
  const { auth, users, conversations, folders, attachments } = controllers;
  const router = Router();
  router.use('/auth', authRouter(auth, signedIn));
  router.use('/users', usersRouter(users, signedIn));
  router.use('/avatars', avatarsRouter(users));
  router.use('/conversations', conversationsRouter(conversations, signedIn));
  router.use('/folders', foldersRouter(folders, signedIn));
  router.use(
    '/attachments',
    attachmentsRouter(attachments, signedIn, signedInForFiles),
  );
  return router;
}
