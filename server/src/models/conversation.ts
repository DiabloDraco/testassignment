import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';
import type { Cipher } from '../utils/cipher.js';
import { encryptedText } from './encrypted.js';

/** Личный диалог или группа. */
export class Conversation extends Model<
  InferAttributes<Conversation>,
  InferCreationAttributes<Conversation>
> {
  declare id: CreationOptional<string>;
  /**
   * «Меньший id:больший id»: не даёт создать два диалога одной пары.
   * У групп null
   */
  declare directKey: string | null;
  /** Дальше только для групп, у диалогов null */
  declare name: CreationOptional<string | null>;
  declare ownerId: CreationOptional<string | null>;
  /** Меняется с каждым новым фото */
  declare avatarId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}

export function initConversation(sequelize: Sequelize, cipher: Cipher): void {
  Conversation.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      directKey: { type: DataTypes.STRING(73), unique: true },
      name: { type: DataTypes.TEXT, ...encryptedText(cipher, 'name') },
      ownerId: DataTypes.UUID,
      avatarId: DataTypes.UUID,
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    { sequelize, tableName: 'conversations' },
  );
}
