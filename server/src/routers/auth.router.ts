import { type RequestHandler, Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.js';
import { limitAttempts } from '../middlewares/rate-limit.js';

export function authRouter(
  auth: AuthController,
  signedIn: RequestHandler,
): Router {
  const router = Router();
  router.post('/register', limitAttempts(), auth.register);
  router.post('/register/resend', limitAttempts(), auth.resend);
  router.post('/register/confirm', limitAttempts(), auth.confirm);
  router.post('/login', limitAttempts(), auth.login);
  router.post('/logout', signedIn, auth.logout);
  router.get('/me', signedIn, auth.me);
  return router;
}
