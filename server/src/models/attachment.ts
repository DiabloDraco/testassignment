import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';
import type { AttachmentView } from '../schemas/attachments.schema.js';
import type { Cipher } from '../utils/cipher.js';
import { encryptedView } from './encrypted.js';

/** Описание файла. Сам файл лежит на диске под тем же id. */
export class Attachment extends Model<
  InferAttributes<Attachment>,
  InferCreationAttributes<Attachment>
> {
  declare id: string;
  declare ownerId: string;
  declare view: AttachmentView;
  /** false: загружен, но ещё не попал ни в одно сообщение */
  declare sent: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

export function initAttachment(sequelize: Sequelize, cipher: Cipher): void {
  Attachment.init(
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      ownerId: { type: DataTypes.UUID, allowNull: false },
      view: {
        type: DataTypes.JSONB,
        allowNull: false,
        ...encryptedView(cipher, 'view'),
      },
      sent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    {
      sequelize,
      tableName: 'attachments',
      // Для уборки файлов, которые загрузили, но не отправили
      indexes: [
        {
          name: 'attachments_unsent_idx',
          fields: ['created_at'],
          where: { sent: false },
        },
      ],
    },
  );
}
