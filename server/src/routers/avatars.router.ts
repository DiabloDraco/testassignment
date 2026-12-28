import { Router } from 'express';
import type { UsersController } from '../controllers/users.controller.js';

export function avatarsRouter(users: UsersController): Router {
  const router = Router();
  // Без входа: тег <img> не умеет слать токен. Адрес содержит случайный id,
  // который меняется с каждым новым фото, поэтому ответ можно кешировать навсегда
  router.get('/:id', users.avatar);
  return router;
}
