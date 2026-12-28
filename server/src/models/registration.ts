import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';

/**
 * Анкета, которая ждёт кода из письма. Лежит отдельно от users: неподтверждённый
 * человек не занимает логин и не попадает в поиск.
 */
export class Registration extends Model<
  InferAttributes<Registration>,
  InferCreationAttributes<Registration>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare username: string;
  declare displayName: string;
  declare passwordHash: string;
  declare codeHash: string;
  declare attempts: CreationOptional<number>;
  declare sentAt: CreationOptional<Date>;
}

export function initRegistration(sequelize: Sequelize): void {
  Registration.init(
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: literal('gen_random_uuid()'),
      },
      email: { type: DataTypes.STRING(254), allowNull: false },
      username: { type: DataTypes.STRING(24), allowNull: false },
      displayName: { type: DataTypes.STRING(48), allowNull: false },
      passwordHash: { type: DataTypes.STRING(200), allowNull: false },
      codeHash: { type: DataTypes.STRING(200), allowNull: false },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      sentAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
    },
    {
      sequelize,
      tableName: 'registrations',
      indexes: [{ name: 'registrations_email_idx', fields: ['email'] }],
    },
  );
}
