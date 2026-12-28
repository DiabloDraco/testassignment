import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/require-auth.js';
import {
  historySchema,
  openConversationSchema,
} from '../schemas/conversations.schema.js';
import type { ConversationsService } from '../services/conversations.service.js';
import type { MessagesService } from '../services/messages.service.js';
import { idParam, parse } from '../utils/validate.js';

export class ConversationsController {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly messages: MessagesService,
  ) {}

  list: RequestHandler = async (_request, response) => {
    response.json(
      await this.conversations.listConversations(currentUser(response)),
    );
  };

  open: RequestHandler = async (request, response) => {
    const { userId } = parse(openConversationSchema, request.body);
    response.json(
      await this.conversations.openDirect(currentUser(response), userId),
    );
  };

  get: RequestHandler = async (request, response) => {
    const id = idParam(request);
    response.json(
      await this.conversations.getConversation(currentUser(response), id),
    );
  };

  history: RequestHandler = async (request, response) => {
    const id = idParam(request);
    const query = parse(historySchema, request.query);
    response.json(
      await this.messages.history(currentUser(response), id, query),
    );
  };
}
