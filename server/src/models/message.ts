import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type NonAttribute,
  Op,
  type Sequelize,
} from 'sequelize';
import type { AttachmentView } from '../schemas/attachments.schema.js';
import type { Cipher } from '../utils/cipher.js';
import type { GroupEvent } from '../utils/group-event.js';
import { encryptedJson, encryptedText, encryptedView } from './encrypted.js';
import type { User } from './user.js';

export class Message extends Model<
  InferAttributes<Message>,
  InferCreationAttributes<Message>
> {
  declare id: CreationOptional<string>;
  declare conversationId: string;
  declare senderId: string;
  /** Придумал клиент: повторная отправка с ним не создаст дубль */
  declare clientId: string;
  declare text: string;
  /** Копия описания файла: история обходится без лишнего JOIN */
  declare attachment: CreationOptional<AttachmentView | null>;
  /** Имя автора на момент пересылки: копия не меняется вместе с ним */
  declare forwardedFrom: CreationOptional<string | null>;
  declare replyToId: CreationOptional<string | null>;
  /** Не сообщение, а запись о том, что случилось с группой */
  declare event: CreationOptional<GroupEvent | null>;
  /** Кто удалил сообщение только у себя. Удалённое у всех стирается совсем */
  declare hiddenFor: CreationOptional<string[]>;
  declare createdAt: CreationOptional<Date>;
  declare sender?: NonAttribute<User>;
  declare replyTo?: NonAttribute<Message | null>;
}

export function initMessage(sequelize: Sequelize, cipher: Cipher): void {
  Message.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        autoIncrementIdentity: true,
      },
      conversationId: { type: DataTypes.UUID, allowNull: false },
      // Пара (senderId, clientId) уникальна: повторная отправка не создаст дубль
      senderId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: 'message_client',
      },
      clientId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: 'message_client',
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
        ...encryptedText(cipher, 'text'),
      },
      attachment: {
        type: DataTypes.JSONB,
        ...encryptedView(cipher, 'attachment'),
      },
      forwardedFrom: DataTypes.STRING(48),
      replyToId: DataTypes.BIGINT,
      event: { type: DataTypes.TEXT, ...encryptedJson(cipher, 'event') },
      hiddenFor: {
        type: DataTypes.ARRAY(DataTypes.UUID),
        allowNull: false,
        defaultValue: [],
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    {
      sequelize,
      tableName: 'messages',
      indexes: [
        {
          name: 'messages_history_idx',
          fields: ['conversation_id', { name: 'id', order: 'DESC' }],
        },
        {
          name: 'messages_reply_idx',
          fields: ['reply_to_id'],
          where: { reply_to_id: { [Op.ne]: null } },
        },
        // По нему сервер узнаёт, остался ли файл хоть в одном сообщении
        {
          name: 'messages_attachment_idx',
          fields: [literal(`(attachment->>'url')`)],
          where: { attachment: { [Op.ne]: null } },
        },
      ],
    },
  );
}
