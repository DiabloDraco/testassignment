import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import { Op } from 'sequelize';
import type { Config } from '../config/config.js';
import { Session } from '../models/index.js';

/** Кто и с какого входа прислал запрос. */
export interface ActiveSession {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
}

/**
 * Входы в аккаунт. Токен подписан, но годен, только пока его вход есть в базе:
 * после выхода украденный токен бесполезен. Проверка одна для HTTP и сокета.
 */
export class SessionsService {
  /** Какой вход закрыт: сокеты сразу рвут его соединения. */
  readonly events = new EventEmitter<{ closed: [string] }>();

  constructor(private readonly config: Config['jwt']) {}

  async open(userId: string): Promise<ActiveSession> {
    const id = randomUUID();
    const token = jwt.sign({ sub: userId, sid: id }, this.config.secret, {
      expiresIn: this.config.expiresIn as SignOptions['expiresIn'],
    });
    const { exp } = jwt.decode(token) as { exp: number };
    const expiresAt = new Date(exp * 1000);
    await Session.destroy({ where: { expiresAt: { [Op.lt]: new Date() } } });
    await Session.create({ id, userId, expiresAt });
    return { id, userId, token, expiresAt };
  }

  /** @returns null, если токен негоден или из этого входа уже вышли */
  async verify(token: unknown): Promise<ActiveSession | null> {
    const id = typeof token === 'string' ? this.readId(token) : null;
    const session = id && (await Session.findByPk(id));
    if (!session) return null;
    const { userId, expiresAt } = session;
    return { id: session.id, userId, token: token as string, expiresAt };
  }

  async close(id: string): Promise<void> {
    await Session.destroy({ where: { id } });
    this.events.emit('closed', id);
  }

  private readId(token: string): string | null {
    try {
      const { sid } = jwt.verify(token, this.config.secret, {
        algorithms: ['HS256'],
      }) as JwtPayload;
      return typeof sid === 'string' ? sid : null;
    } catch {
      return null;
    }
  }
}
