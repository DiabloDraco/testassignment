import { Sequelize } from 'sequelize';
import { initModels } from '../models/index.js';
import type { Cipher } from '../utils/cipher.js';
import { upgradeTables } from './upgrade.js';

/** Подключается к базе и создаёт по моделям таблицы, которых в ней ещё нет. */
export async function openDatabase(
  url: string,
  cipher: Cipher,
): Promise<Sequelize> {
  const db = new Sequelize(url, {
    dialect: 'postgres',
    logging: false,
    pool: { max: 10 },
    // В коде createdAt, в базе created_at. Время ставит база, без updated_at
    define: { underscored: true, timestamps: false },
  });
  initModels(db, cipher);
  await upgradeTables(db);
  // Без force и alter: готовые таблицы и данные в них sync не меняет
  await db.sync();
  return db;
}
