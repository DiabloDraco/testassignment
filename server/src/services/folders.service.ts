import { EventEmitter } from 'node:events';
import type { Sequelize, Transaction } from 'sequelize';
import { Participant } from '../models/index.js';
import { Folder, FolderItem } from '../models/index.js';
import { badRequest, notFound } from '../utils/http-error.js';
import type { SaveFolderDto } from '../schemas/folders.schema.js';

export interface FolderView {
  id: string;
  name: string;
  conversationIds: string[];
}

const MAX_FOLDERS = 20;

/** Личные папки: каждый раскладывает диалоги по-своему. */
export class FoldersService {
  /** Кому и какой новый список папок показать. */
  readonly events = new EventEmitter<{ changed: [string, FolderView[]] }>();

  constructor(private readonly db: Sequelize) {}

  async list(userId: string): Promise<FolderView[]> {
    const folders = await Folder.findAll({
      where: { userId },
      include: 'items',
      order: [
        ['createdAt', 'ASC'],
        ['id', 'ASC'],
        ['items', 'conversationId', 'ASC'],
      ],
    });
    return folders.map(({ id, name, items = [] }) => ({
      id,
      name,
      conversationIds: items.map(({ conversationId }) => conversationId),
    }));
  }

  async create(userId: string, dto: SaveFolderDto): Promise<FolderView> {
    const id = await this.db.transaction(async (transaction) => {
      const count = await Folder.count({ where: { userId }, transaction });
      if (count >= MAX_FOLDERS) {
        throw badRequest(`Папок может быть не больше ${MAX_FOLDERS}`);
      }
      const folder = await Folder.create(
        { userId, name: dto.name },
        { transaction },
      );
      await this.fill(transaction, folder, dto.conversationIds);
      return folder.id;
    });
    return this.announce(userId, id);
  }

  async update(
    userId: string,
    id: string,
    dto: SaveFolderDto,
  ): Promise<FolderView> {
    await this.db.transaction(async (transaction) => {
      // Блокируем строку, чтобы два устройства не смешали содержимое папки
      const folder = await Folder.findOne({
        where: { id, userId },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!folder) throw notFound('Папка не найдена');
      await folder.update({ name: dto.name }, { transaction });
      await FolderItem.destroy({ where: { folderId: id }, transaction });
      await this.fill(transaction, folder, dto.conversationIds);
    });
    return this.announce(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!(await Folder.destroy({ where: { id, userId } }))) {
      throw notFound('Папка не найдена');
    }
    this.events.emit('changed', userId, await this.list(userId));
  }

  /** Кладёт только свои диалоги, чужие id молча пропускает. */
  private async fill(
    transaction: Transaction,
    { id: folderId, userId }: Folder,
    conversationIds: string[],
  ): Promise<void> {
    const mine = await Participant.findAll({
      where: { userId, conversationId: conversationIds },
      transaction,
    });
    await FolderItem.bulkCreate(
      mine.map(({ conversationId }) => ({ folderId, conversationId })),
      { transaction },
    );
  }

  private async announce(userId: string, id: string): Promise<FolderView> {
    const folders = await this.list(userId);
    this.events.emit('changed', userId, folders);
    const folder = folders.find((item) => item.id === id);
    if (!folder) throw notFound('Папка не найдена');
    return folder;
  }
}
