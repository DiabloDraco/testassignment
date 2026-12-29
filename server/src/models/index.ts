import type { Sequelize } from 'sequelize';
import type { Cipher } from '../utils/cipher.js';
import { Session, initSession } from './session.js';
import { User, initUser } from './user.js';
import { Avatar, initAvatar } from './avatar.js';
import { Conversation, initConversation } from './conversation.js';
import { Participant, initParticipant } from './participant.js';
import { Message, initMessage } from './message.js';
import { Folder, initFolder } from './folder.js';
import { FolderItem, initFolderItem } from './folder-item.js';
import { Attachment, initAttachment } from './attachment.js';
import { Registration, initRegistration } from './registration.js';
import { CodeLimit, initCodeLimit } from './code-limit.js';

export {
  User,
  Session,
  Avatar,
  Conversation,
  Participant,
  Message,
  Folder,
  FolderItem,
  Attachment,
  Registration,
  CodeLimit,
};

/** Описывает таблицы и связи между ними. Саму базу не трогает. */
export function initModels(sequelize: Sequelize, cipher: Cipher): void {
  initUser(sequelize);
  initSession(sequelize);
  initAvatar(sequelize);
  initConversation(sequelize, cipher);
  initParticipant(sequelize);
  initMessage(sequelize, cipher);
  initFolder(sequelize);
  initFolderItem(sequelize);
  initAttachment(sequelize, cipher);
  initRegistration(sequelize);
  initCodeLimit(sequelize);

  // Вместе с человеком, диалогом или папкой база удаляет всё, что им принадлежит
  const owned = { onDelete: 'CASCADE', onUpdate: 'NO ACTION' } as const;

  Session.belongsTo(User, { ...owned, foreignKey: 'userId' });
  Avatar.belongsTo(User, { ...owned, foreignKey: 'userId' });
  Attachment.belongsTo(User, { ...owned, foreignKey: 'ownerId' });

  // Фото есть и у людей, и у групп
  Avatar.belongsTo(Conversation, { ...owned, foreignKey: 'conversationId' });
  // Группа переживёт своего создателя
  Conversation.belongsTo(User, {
    foreignKey: 'ownerId',
    onDelete: 'SET NULL',
    onUpdate: 'NO ACTION',
  });

  Participant.belongsTo(User, { ...owned, as: 'user', foreignKey: 'userId' });
  Participant.belongsTo(Conversation, {
    ...owned,
    foreignKey: 'conversationId',
  });

  Message.belongsTo(Conversation, { ...owned, foreignKey: 'conversationId' });
  Message.belongsTo(User, { ...owned, as: 'sender', foreignKey: 'senderId' });
  // Ответ остаётся и без исходного сообщения, просто теряет цитату
  Message.belongsTo(Message, {
    as: 'replyTo',
    foreignKey: 'replyToId',
    onDelete: 'SET NULL',
    onUpdate: 'NO ACTION',
  });

  Folder.belongsTo(User, { ...owned, foreignKey: 'userId' });
  Folder.hasMany(FolderItem, { ...owned, as: 'items', foreignKey: 'folderId' });
  FolderItem.belongsTo(Conversation, {
    ...owned,
    foreignKey: 'conversationId',
  });
}
