import {
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  literal,
  Model,
  type Sequelize,
} from 'sequelize';

/** Сколько писем с кодом уже ушло. key: "email:…", "browser:…" или "ip:…" */
export class CodeLimit extends Model<
  InferAttributes<CodeLimit>,
  InferCreationAttributes<CodeLimit>
> {
  declare key: string;
  declare sends: number;
  declare lastSentAt: Date;
  declare windowStartedAt: Date;
  declare bannedUntil: Date | null;
}

export function initCodeLimit(sequelize: Sequelize): void {
  CodeLimit.init(
    {
      key: { type: DataTypes.STRING(300), primaryKey: true },
      sends: { type: DataTypes.INTEGER, allowNull: false },
      lastSentAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
      windowStartedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: literal('now()'),
      },
      bannedUntil: DataTypes.DATE,
    },
    { sequelize, tableName: 'code_limits' },
  );
}
