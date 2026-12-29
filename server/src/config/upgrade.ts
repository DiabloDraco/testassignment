import { QueryTypes, type Sequelize } from 'sequelize';

/**
 * sync() создаёт только новые таблицы, а готовые не трогает. Здесь базе,
 * созданной до появления групп, добавляются недостающие столбцы. Строки
 * не меняются, поэтому прежняя версия сервера с такой базой тоже работает.
 */
export async function upgradeTables(db: Sequelize): Promise<void> {
  const [{ outdated }] = await db.query<{ outdated: boolean }>(
    `SELECT to_regclass('conversations') IS NOT NULL
        AND NOT EXISTS (
          SELECT FROM pg_attribute
          WHERE attrelid = to_regclass('conversations')
            AND attname = 'owner_id' AND NOT attisdropped
        ) AS outdated`,
    { type: QueryTypes.SELECT },
  );
  if (!outdated) return;
  // Всё или ничего: прерванное обновление не оставит базу наполовину новой
  await db.transaction((transaction) =>
    db.query(
      `ALTER TABLE conversations
         ALTER COLUMN direct_key DROP NOT NULL,
         ADD COLUMN name text,
         ADD COLUMN avatar_id uuid,
         ADD COLUMN owner_id uuid REFERENCES users (id) ON DELETE SET NULL;
       ALTER TABLE conversation_participants
         ADD COLUMN joined_message_id bigint NOT NULL DEFAULT '0';
       ALTER TABLE messages ADD COLUMN event text;
       ALTER TABLE avatars
         ALTER COLUMN user_id DROP NOT NULL,
         ADD COLUMN conversation_id uuid UNIQUE
           REFERENCES conversations (id) ON DELETE CASCADE;`,
      { transaction },
    ),
  );
}
