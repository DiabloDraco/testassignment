import {
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';

/** Диалог, который лежит в папке. */
export class FolderItem extends Model<
  InferAttributes<FolderItem>,
  InferCreationAttributes<FolderItem>
> {
  declare folderId: string;
  declare conversationId: string;
}

export function initFolderItem(sequelize: Sequelize): void {
  FolderItem.init(
    {
      folderId: { type: DataTypes.UUID, primaryKey: true },
      conversationId: { type: DataTypes.UUID, primaryKey: true },
    },
    { sequelize, tableName: 'folder_conversations' },
  );
}
