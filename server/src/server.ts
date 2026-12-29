import { createServer, type Server } from 'node:http';
import cors from 'cors';
import express from 'express';
import type { Sequelize } from 'sequelize';
import type { Config } from './config/config.js';
import { openDatabase } from './config/database.js';
import { AuthController } from './controllers/auth.controller.js';
import { UsersController } from './controllers/users.controller.js';
import { ConversationsController } from './controllers/conversations.controller.js';
import { GroupsController } from './controllers/groups.controller.js';
import { FoldersController } from './controllers/folders.controller.js';
import { AttachmentsController } from './controllers/attachments.controller.js';
import { errorHandler, unknownRoute } from './middlewares/error-handler.js';
import { requireAuth, requireFileAuth } from './middlewares/require-auth.js';
import { apiRouter } from './routers/index.js';
import { CodeLimiter } from './services/code-limiter.service.js';
import { AttachmentsService } from './services/attachments.service.js';
import { AuthService } from './services/auth.service.js';
import { ConversationsService } from './services/conversations.service.js';
import { encryptExisting } from './services/encrypt-existing.js';
import { FoldersService } from './services/folders.service.js';
import { GroupsService } from './services/groups.service.js';
import { MailService } from './services/mail.service.js';
import { MessagesService } from './services/messages.service.js';
import { PresenceService } from './services/presence.service.js';
import { RegistrationService } from './services/registration.service.js';
import { SessionsService } from './services/sessions.service.js';
import { UsersService } from './services/users.service.js';
import { Cipher } from './utils/cipher.js';
import { ChatSockets } from './sockets/chat.sockets.js';

export interface ChatServer {
  http: Server;
  db: Sequelize;
  close(): Promise<void>;
}

/**
 * Собирает сервер из частей. Порт открывает вызывающий.
 * @param mail тесты передают сюда заглушку вместо настоящей почты
 */
export async function createChatServer(
  config: Config,
  mail: Pick<MailService, 'configured' | 'send' | 'check'> = new MailService(
    config.mail,
  ),
): Promise<ChatServer> {
  const cipher = new Cipher(config.encryptionKey);
  const db = await openDatabase(config.databaseUrl, cipher);
  await encryptExisting(db, config.uploadsDir, cipher);

  const presence = new PresenceService();
  const sessions = new SessionsService(config.jwt);
  const users = new UsersService(db, presence);
  const folders = new FoldersService(db);
  const attachments = new AttachmentsService(db, config.uploadsDir, cipher);
  const conversations = new ConversationsService(db, users, attachments);
  const groups = new GroupsService(db, conversations, attachments);
  const messages = new MessagesService(db, conversations, attachments);
  const auth = new AuthService(users, sessions);
  const limiter = new CodeLimiter(db, config.codes);
  const registration = new RegistrationService(users, mail, limiter);

  const app = express();
  // Чей X-Forwarded-For считать правдой. Остальным не верим: иначе, подставив
  // чужой адрес в заголовок, можно обойти бан по IP
  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json());

  const controllers = {
    auth: new AuthController(auth, registration),
    users: new UsersController(users),
    conversations: new ConversationsController(conversations, messages),
    groups: new GroupsController(groups),
    folders: new FoldersController(folders),
    attachments: new AttachmentsController(attachments),
  };
  app.use(
    '/api',
    apiRouter(controllers, requireAuth(sessions), requireFileAuth(sessions)),
  );
  app.use(unknownRoute);
  app.use(errorHandler);

  const http = createServer(app);
  const sockets = new ChatSockets(http, config.corsOrigins, {
    conversations,
    groups,
    messages,
    users,
    folders,
    presence,
    sessions,
  });
  await attachments.start();
  mail.check();

  return {
    http,
    db,
    async close() {
      attachments.stop();
      await sockets.close();
      await db.close();
    },
  };
}
