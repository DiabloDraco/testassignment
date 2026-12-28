import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import type { FolderItem } from './folder-item.js';

export class Folder extends Model<
  InferAttributes<Folder>,
  InferCreationAttributes<Folder>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare name: string;
  declare createdAt: CreationOptional<Date>;
  declare items?: NonAttribute<FolderItem[]>;
}

export function initFolder(sequelize: Sequelize): void {
  Folder.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      userId: { type: DataTypes.UUID, allowNull: false },
      name: { type: DataTypes.STRING(24), allowNull: false },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    {
      sequelize,
      tableName: 'folders',
      indexes: [{ name: 'folders_user_idx', fields: ['user_id'] }],
    },
  );
}
