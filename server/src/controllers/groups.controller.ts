import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/require-auth.js';
import {
  addMembersSchema,
  createGroupSchema,
  renameGroupSchema,
} from '../schemas/groups.schema.js';
import type { GroupsService } from '../services/groups.service.js';
import { idParam, parse, uuid } from '../utils/validate.js';

export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  create: RequestHandler = async (request, response) => {
    const dto = parse(createGroupSchema, request.body);
    response
      .status(201)
      .json(await this.groups.create(currentUser(response), dto));
  };

  rename: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const { name } = parse(renameGroupSchema, request.body);
    response.json(await this.groups.rename(currentUser(response), id, name));
  };

  setAvatar: RequestHandler = async (request, response) => {
    const id = idParam(request);
    response.json(
      await this.groups.setAvatar(currentUser(response), id, request.body),
    );
  };

  removeAvatar: RequestHandler = async (request, response) => {
    const id = idParam(request);
    response.json(await this.groups.setAvatar(currentUser(response), id, null));
  };

  addMembers: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const { userIds } = parse(addMembersSchema, request.body);
    response.json(
      await this.groups.addMembers(currentUser(response), id, userIds),
    );
  };

  removeMember: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const targetId = parse(uuid, request.params.userId);
    await this.groups.removeMember(currentUser(response), id, targetId);
    response.status(204).end();
  };

  remove: RequestHandler = async (request, response) => {
    await this.groups.remove(currentUser(response), idParam(request));
    response.status(204).end();
  };
}
