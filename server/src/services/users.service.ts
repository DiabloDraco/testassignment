import { EventEmitter } from 'node:events';
import { Op, type Sequelize, UniqueConstraintError } from 'sequelize';
import { Avatar, User } from '../models/index.js';
import { badRequest, conflict, unauthorized } from '../utils/http-error.js';
import { detectImageType } from '../utils/image-type.js';
import type { PresenceService } from './presence.service.js';

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  /** Путь к фото на этом же сервере */
  avatarUrl: string | null;
  online: boolean;
  lastSeenAt: string | null;
}

const usernameTaken = () => conflict('Этот логин уже занят');
const emailTaken = () => conflict('На этот email уже есть аккаунт');

export class UsersService {
  /** Кто сменил имя или фото: сокеты рассылают это остальным. */
  readonly events = new EventEmitter<{ updated: [PublicUser] }>();

  constructor(
    private readonly db: Sequelize,
    private readonly presence: PresenceService,
  ) {}

  async create(
    data: Pick<User, 'email' | 'username' | 'displayName' | 'passwordHash'>,
  ): Promise<User> {
    try {
      return await User.create(data);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const { constraint } = error.parent as { constraint?: string };
        throw constraint === 'users_email_key' ? emailTaken() : usernameTaken();
      }
      throw error;
    }
  }

  /** Проверка до отправки письма. Последнее слово за уникальностью в базе. */
  async assertFree(username: string, email: string): Promise<void> {
    if (await User.count({ where: { username } })) throw usernameTaken();
    if (await User.count({ where: { email } })) throw emailTaken();
  }

  findById(id: string): Promise<User | null> {
    return User.findByPk(id);
  }

  findWithPassword(username: string): Promise<User | null> {
    return User.unscoped().findOne({ where: { username } });
  }

  async search(query: string, exceptId: string): Promise<PublicUser[]> {
    const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
    const found = await User.findAll({
      where: {
        id: { [Op.ne]: exceptId },
        [Op.or]: [
          { username: { [Op.iLike]: pattern } },
          { displayName: { [Op.iLike]: pattern } },
        ],
      },
      order: ['displayName'],
      limit: 30,
    });
    return found.map((user) => this.toPublic(user));
  }

  async rename(id: string, displayName: string): Promise<PublicUser> {
    await User.update({ displayName }, { where: { id } });
    return this.announce(id);
  }

  async setAvatar(id: string, data: unknown): Promise<PublicUser> {
    const type = Buffer.isBuffer(data) ? detectImageType(data) : null;
    if (!type) throw badRequest('Нужна картинка JPEG, PNG или WebP');
    await this.replaceAvatar(id, { type, data: data as Buffer });
    return this.announce(id);
  }

  async removeAvatar(id: string): Promise<PublicUser> {
    await this.replaceAvatar(id, null);
    return this.announce(id);
  }

  findAvatar(id: string): Promise<Avatar | null> {
    return Avatar.findByPk(id);
  }

  async touchLastSeen(...ids: string[]): Promise<Date> {
    const lastSeenAt = new Date();
    if (ids.length) await User.update({ lastSeenAt }, { where: { id: ids } });
    return lastSeenAt;
  }

  toPublic(
    user: Pick<
      User,
      'id' | 'username' | 'displayName' | 'avatarId' | 'lastSeenAt'
    >,
  ): PublicUser {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarId && `/api/avatars/${user.avatarId}`,
      online: this.presence.isOnline(user.id),
      lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    };
  }

  /** У нового фото новый id, поэтому его адрес можно кешировать навсегда. */
  private async replaceAvatar(
    userId: string,
    image: Pick<Avatar, 'type' | 'data'> | null,
  ): Promise<void> {
    await this.db.transaction(async (transaction) => {
      // Замок: два фото сразу с двух устройств заменят друг друга по очереди
      const user = await User.findByPk(userId, {
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!user) throw unauthorized('Нужно войти заново');
      await Avatar.destroy({ where: { userId }, transaction });
      const avatar =
        image && (await Avatar.create({ userId, ...image }, { transaction }));
      await user.update({ avatarId: avatar?.id ?? null }, { transaction });
    });
  }

  private async announce(id: string): Promise<PublicUser> {
    const user = await this.findById(id);
    if (!user) throw unauthorized('Нужно войти заново');
    const profile = this.toPublic(user);
    this.events.emit('updated', profile);
    return profile;
  }
}
