import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';

export class User extends Model<
  InferAttributes<User>,
  InferCreationAttributes<User>
> {
  declare id: CreationOptional<string>;
  declare username: string;
  /** null у аккаунтов, созданных до входа по почте. Другим не показываем */
  declare email: string | null;
  declare displayName: string;
  declare passwordHash: string;
  declare lastSeenAt: CreationOptional<Date | null>;
  /** Меняется с каждым новым фото. null, если фото нет */
  declare avatarId: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}

export function initUser(sequelize: Sequelize): void {
  User.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      username: { type: DataTypes.STRING(24), allowNull: false, unique: true },
      email: { type: DataTypes.STRING(254), unique: true },
      displayName: { type: DataTypes.STRING(48), allowNull: false },
      passwordHash: { type: DataTypes.STRING(200), allowNull: false },
      lastSeenAt: DataTypes.DATE,
      avatarId: DataTypes.UUID,
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    {
      sequelize,
      tableName: 'users',
      // Хеш и почту читаем, только когда просим явно: User.unscoped()
      defaultScope: { attributes: { exclude: ['passwordHash', 'email'] } },
    },
  );
}
