import { raw, type RequestHandler, Router } from 'express';
import type { GroupsController } from '../controllers/groups.controller.js';
import { AVATAR_TYPES, MAX_AVATAR_BYTES } from '../utils/image-type.js';

/** Список и историю группы отдаёт /conversations, как у любого диалога. */
export function groupsRouter(
  groups: GroupsController,
  signedIn: RequestHandler,
): Router {
  const router = Router();
  router.use(signedIn);
  router.post('/', groups.create);
  router.patch('/:id', groups.rename);
  router.delete('/:id', groups.remove);
  router.put(
    '/:id/avatar',
    raw({ type: AVATAR_TYPES, limit: MAX_AVATAR_BYTES }),
    groups.setAvatar,
  );
  router.delete('/:id/avatar', groups.removeAvatar);
  router.post('/:id/members', groups.addMembers);
  // Свой id вместо чужого: выйти из группы
  router.delete('/:id/members/:userId', groups.removeMember);
  return router;
}
