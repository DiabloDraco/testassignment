import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { User } from './user.js';

export class Participant extends Model<
  InferAttributes<Participant>,
  InferCreationAttributes<Participant>
> {
  declare conversationId: string;
  declare userId: string;
  // bigint приходит из pg строкой
  declare lastReadMessageId: CreationOptional<string>;
  declare user?: NonAttribute<User>;
}

export function initParticipant(sequelize: Sequelize): void {
  Participant.init(
    {
      conversationId: { type: DataTypes.UUID, primaryKey: true },
      userId: { type: DataTypes.UUID, primaryKey: true },
      lastReadMessageId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: '0',
      },
    },
    {
      sequelize,
      tableName: 'conversation_participants',
      indexes: [
        { name: 'conversation_participants_user_idx', fields: ['user_id'] },
      ],
    },
  );
}
