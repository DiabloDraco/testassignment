import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';

/** Картинки в отдельной таблице, чтобы не читать их вместе с пользователями. */
export class Avatar extends Model<
  InferAttributes<Avatar>,
  InferCreationAttributes<Avatar>
> {
  declare id: CreationOptional<string>;
  /** Чьё фото: человека или группы */
  declare userId: CreationOptional<string | null>;
  declare conversationId: CreationOptional<string | null>;
  declare type: string;
  declare data: Buffer;
}

export function initAvatar(sequelize: Sequelize): void {
  Avatar.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      userId: { type: DataTypes.UUID, unique: true },
      conversationId: { type: DataTypes.UUID, unique: true },
      type: { type: DataTypes.STRING(20), allowNull: false },
      data: { type: DataTypes.BLOB, allowNull: false },
    },
    { sequelize, tableName: 'avatars' },
  );
}
