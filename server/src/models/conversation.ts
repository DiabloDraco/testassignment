import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';

export class Conversation extends Model<
  InferAttributes<Conversation>,
  InferCreationAttributes<Conversation>
> {
  declare id: CreationOptional<string>;
  /** «Меньший id:больший id»: не даёт создать два диалога одной пары */
  declare directKey: string;
  declare createdAt: CreationOptional<Date>;
}

export function initConversation(sequelize: Sequelize): void {
  Conversation.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      directKey: { type: DataTypes.STRING(73), allowNull: false, unique: true },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    { sequelize, tableName: 'conversations' },
  );
}
