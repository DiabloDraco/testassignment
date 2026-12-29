import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { type Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  literal,
  Op,
  type Sequelize,
  type Transaction,
  where,
} from 'sequelize';
import { Attachment, Message, Participant } from '../models/index.js';
import { badRequest, notFound, tooLarge } from '../utils/http-error.js';
import { logger } from '../utils/logger.js';
import type {
  AttachmentInfo,
  AttachmentView,
} from '../schemas/attachments.schema.js';
import type { Cipher } from '../utils/cipher.js';
import { visibleTo } from '../utils/message-view.js';
import { normalizeInfo } from '../utils/media-type.js';

export const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const FORGET_UNSENT_MS = 24 * 60 * 60 * 1000;

export const fileTooLarge = () => tooLarge('Файл больше 50 МБ');

/** Запись именно такая, чтобы работал индекс messages_attachment_idx */
const withFile = (url: string) => where(literal(`attachment->>'url'`), url);

/** Сами файлы лежат на диске зашифрованными, а в базе только их описание. */
export class AttachmentsService {
  private cleanup?: NodeJS.Timeout;

  constructor(
    private readonly db: Sequelize,
    private readonly directory: string,
    private readonly cipher: Cipher,
  ) {}

  async start(): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const run = () =>
      void this.removeUnsent().catch((error) => logger.error(error));
    run();
    this.cleanup = setInterval(run, CLEANUP_INTERVAL_MS);
  }

  stop(): void {
    clearInterval(this.cleanup);
  }

  /** Пишет поток сразу на диск, поэтому большой файл не занимает память. */
  async save(
    ownerId: string,
    info: AttachmentInfo,
    body: Readable,
  ): Promise<{ id: string }> {
    const id = randomUUID();
    const path = join(this.directory, id);
    let size = 0;
    const limit = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        size += chunk.length;
        if (size > MAX_ATTACHMENT_BYTES) done(fileTooLarge());
        else done(null, chunk);
      },
    });

    try {
      await pipeline(
        body,
        limit,
        this.cipher.encryptFile(),
        createWriteStream(path, { flags: 'wx' }),
      );
      if (size === 0) throw badRequest('Файл пустой');
      const { parts } = info;
      if (parts && parts.reduce((sum, part) => sum + part.size, 0) !== size) {
        throw badRequest('Размеры частей не сходятся с файлом');
      }
      await Attachment.create({
        id,
        ownerId,
        view: { ...normalizeInfo(info), size, url: `/api/attachments/${id}` },
      });
      return { id };
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }
  }

  /** Описание файла, если он свой или лежит в видимом человеку сообщении. */
  async findFor(userId: string, id: string): Promise<AttachmentView> {
    const attachment = await Attachment.findByPk(id);
    if (!attachment) throw notFound('Файл не найден');
    const { ownerId, view } = attachment;
    if (ownerId !== userId && !(await this.isShared(userId, view.url))) {
      throw notFound('Файл не найден');
    }
    return view;
  }

  /** Расшифрованные байты с start по end включительно. */
  read(
    id: string,
    size: number,
    start: number,
    end: number,
  ): AsyncIterable<Buffer> {
    return this.cipher.decryptFile(join(this.directory, id), size, start, end);
  }

  /** Отмечает файл отправленным. Прикрепить можно только свой. */
  async claim(
    transaction: Transaction,
    ownerId: string,
    id: string,
  ): Promise<AttachmentView> {
    const attachment = await Attachment.findOne({
      where: { id, ownerId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (!attachment) throw notFound('Файл не найден');
    await attachment.update({ sent: true }, { transaction });
    return attachment.view;
  }

  /**
   * Забывает файл, если его не осталось ни в одном сообщении.
   * @returns id, который после транзакции надо отдать в removeFile
   */
  async release(
    transaction: Transaction,
    { url }: AttachmentView,
  ): Promise<string | null> {
    const attachment = await Attachment.findByPk(url.split('/').at(-1), {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (!attachment) return null;
    const used = await Message.count({
      where: withFile(url),
      transaction,
    });
    if (used) return null;
    await attachment.destroy({ transaction });
    return attachment.id;
  }

  /** То же для всех файлов из стёртых сообщений. */
  async releaseAll(
    transaction: Transaction,
    messages: Pick<Message, 'attachment'>[],
  ): Promise<string[]> {
    const files = new Map(
      messages.flatMap(({ attachment }) =>
        attachment ? [[attachment.url, attachment]] : [],
      ),
    );
    const released: string[] = [];
    for (const file of files.values()) {
      const id = await this.release(transaction, file);
      if (id) released.push(id);
    }
    return released;
  }

  removeFile(id: string): Promise<void> {
    return rm(join(this.directory, id), { force: true });
  }

  private async isShared(userId: string, url: string): Promise<boolean> {
    const messages = await Message.findAll({
      attributes: ['conversationId'],
      where: { [Op.and]: [withFile(url), visibleTo(userId)] },
    });
    const conversationId = messages.map((item) => item.conversationId);
    return (await Participant.count({ where: { userId, conversationId } })) > 0;
  }

  /** Загрузили, но за сутки так и не отправили: такие файлы никому не видны. */
  private async removeUnsent(): Promise<void> {
    const ids = await this.db.transaction(async (transaction) => {
      const unsent = await Attachment.findAll({
        attributes: ['id'],
        where: {
          sent: false,
          createdAt: { [Op.lt]: new Date(Date.now() - FORGET_UNSENT_MS) },
        },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      const ids = unsent.map(({ id }) => id);
      await Attachment.destroy({ where: { id: ids }, transaction });
      return ids;
    });
    await Promise.all(ids.map((id) => this.removeFile(id)));
  }
}
