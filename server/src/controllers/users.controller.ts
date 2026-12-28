import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/require-auth.js';
import { profileSchema, searchSchema } from '../schemas/users.schema.js';
import type { UsersService } from '../services/users.service.js';
import { notFound } from '../utils/http-error.js';
import { idParam, parse } from '../utils/validate.js';

export class UsersController {
  constructor(private readonly users: UsersService) {}

  search: RequestHandler = async (request, response) => {
    const { search = '' } = parse(searchSchema, request.query);
    response.json(await this.users.search(search, currentUser(response)));
  };

  rename: RequestHandler = async (request, response) => {
    const { displayName } = parse(profileSchema, request.body);
    response.json(await this.users.rename(currentUser(response), displayName));
  };

  setAvatar: RequestHandler = async (request, response) => {
    response.json(
      await this.users.setAvatar(currentUser(response), request.body),
    );
  };

  removeAvatar: RequestHandler = async (_request, response) => {
    response.json(await this.users.removeAvatar(currentUser(response)));
  };

  avatar: RequestHandler = async (request, response) => {
    const avatar = await this.users.findAvatar(idParam(request));
    if (!avatar) throw notFound('Фото не найдено');
    response
      .set({
        'Content-Type': avatar.type,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(avatar.data);
  };
}
