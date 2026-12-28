import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/require-auth.js';
import { folderSchema } from '../schemas/folders.schema.js';
import type { FoldersService } from '../services/folders.service.js';
import { idParam, parse } from '../utils/validate.js';

export class FoldersController {
  constructor(private readonly folders: FoldersService) {}

  list: RequestHandler = async (_request, response) => {
    response.json(await this.folders.list(currentUser(response)));
  };

  create: RequestHandler = async (request, response) => {
    const dto = parse(folderSchema, request.body);
    response
      .status(201)
      .json(await this.folders.create(currentUser(response), dto));
  };

  update: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const dto = parse(folderSchema, request.body);
    response.json(await this.folders.update(currentUser(response), id, dto));
  };

  remove: RequestHandler = async (request, response) => {
    await this.folders.remove(currentUser(response), idParam(request));
    response.status(204).end();
  };
}
