import { raw, type RequestHandler, Router } from 'express';
import type { UsersController } from '../controllers/users.controller.js';
import { AVATAR_TYPES, MAX_AVATAR_BYTES } from '../utils/image-type.js';

export function usersRouter(
  users: UsersController,
  signedIn: RequestHandler,
): Router {
  const router = Router();
  router.use(signedIn);
  router.get('/', users.search);
  router.patch('/me', users.rename);
  // Тело запроса: сама картинка, без multipart
  router.put(
    '/me/avatar',
    raw({ type: AVATAR_TYPES, limit: MAX_AVATAR_BYTES }),
    users.setAvatar,
  );
  router.delete('/me/avatar', users.removeAvatar);
  return router;
}
