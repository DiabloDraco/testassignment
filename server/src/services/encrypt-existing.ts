import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { literal, Op, type Sequelize } from 'sequelize';
import { sealView } from '../models/encrypted.js';
import { Attachment, Message } from '../models/index.js';
import type { AttachmentView } from '../schemas/attachments.schema.js';
import { type Cipher, isEncryptedFile, TEXT_PREFIX } from '../utils/cipher.js';
import { logger } from '../utils/logger.js';

const BATCH = 500;

/**
 * Шифрует то, что сохранили до появления шифрования. Если прервать, в следующий
 * раз продолжит с того же места. На зашифрованной базе ничего не делает.
 */
export async function encryptExisting(
  db: Sequelize,
  directory: string,
  cipher: Cipher,
): Promise<void> {
  await checkKey(cipher);
  const files = await encryptAttachments(db, directory, cipher);
  const messages = await encryptMessages(db, cipher);
  if (!files && !messages) return;
  // PostgreSQL держит старые версии строк, пока таблицу не перепишут
  await db.query('VACUUM FULL messages');
  await db.query('VACUUM FULL attachments');
  logger.info(`Зашифровано: сообщений ${messages}, файлов ${files}`);
}

/** С чужим ключом лучше не запускаться, чем смешать в базе два шифра. */
async function checkKey(cipher: Cipher): Promise<void> {
  const message = await Message.findOne({
    attributes: ['text'],
    where: { text: { [Op.startsWith]: TEXT_PREFIX } },
    raw: true,
  });
  const attachment = await Attachment.findOne({
    attributes: ['view'],
    where: literal(`view->>'sealed' IS NOT NULL`),
    raw: true,
  });
  const samples = [
    message?.text,
    (attachment?.view as { sealed?: string } | undefined)?.sealed,
  ];
  try {
    for (const sample of samples) if (sample) cipher.decrypt(sample);
  } catch {
    throw new Error(
      'ENCRYPTION_KEY не подходит к этой базе: верните ключ, которым её зашифровали',
    );
  }
}

async function encryptMessages(db: Sequelize, cipher: Cipher): Promise<number> {
  let count = 0;
  for (;;) {
    // raw: читаем как лежит в базе, без расшифровки
    const rows = await Message.findAll({
      attributes: ['id', 'text', 'attachment'],
      where: { text: { [Op.notLike]: `${TEXT_PREFIX}%` } },
      order: ['id'],
      limit: BATCH,
      raw: true,
    });
    if (rows.length === 0) return count;
    for (const { id, text, attachment } of rows) {
      await db.query(
        'UPDATE messages SET text = $1, attachment = $2::jsonb WHERE id = $3',
        {
          bind: [
            cipher.encrypt(text),
            attachment && JSON.stringify(sealView(cipher, attachment)),
            id,
          ],
        },
      );
    }
    count += rows.length;
  }
}

async function encryptAttachments(
  db: Sequelize,
  directory: string,
  cipher: Cipher,
): Promise<number> {
  const rows = await Attachment.findAll({
    attributes: ['id', 'view'],
    where: literal(`view->>'sealed' IS NULL`),
    raw: true,
  });
  for (const { id, view } of rows) {
    await encryptFile(join(directory, id), view, cipher);
    await db.query('UPDATE attachments SET view = $1::jsonb WHERE id = $2', {
      bind: [JSON.stringify(sealView(cipher, view)), id],
    });
  }
  return rows.length;
}

/** Меняет файл на зашифрованный, только убедившись, что он читается. */
async function encryptFile(
  path: string,
  { size }: AttachmentView,
  cipher: Cipher,
): Promise<void> {
  const exists = await stat(path).catch(() => null);
  if (!exists || (await isEncryptedFile(path))) return;
  const draft = `${path}.tmp`;
  try {
    await pipeline(
      createReadStream(path),
      cipher.encryptFile(),
      createWriteStream(draft),
    );
    const [before, after] = await Promise.all([
      hash(createReadStream(path)),
      hash(cipher.decryptFile(draft, size)),
    ]);
    if (before !== after) throw new Error(`Файл не сошёлся: ${path}`);
    await rename(draft, path);
  } finally {
    await rm(draft, { force: true });
  }
}

async function hash(source: AsyncIterable<Buffer>): Promise<string> {
  const sum = createHash('sha256');
  for await (const chunk of source) sum.update(chunk);
  return sum.digest('hex');
}
