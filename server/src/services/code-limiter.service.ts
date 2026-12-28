import { literal, Op, type Sequelize } from 'sequelize';
import type { Config } from '../config/config.js';
import { CodeLimit } from '../models/index.js';
import { tooMany } from '../utils/http-error.js';
import { ipKey } from '../utils/ip-key.js';

/** Кто просит код. */
export interface Requester {
  ip?: string;
  /** Метка браузера из cookie */
  browser: string;
}

export interface CodeSlot {
  keys: string[];
  /** Через сколько секунд можно просить следующий код */
  retryAfter: number;
}

interface Rule {
  key: string;
  limit: number;
  /** Ждать ли минуту между письмами */
  pause: boolean;
}

/**
 * Не даёт засыпать людей письмами. Считаем отправки трижды:
 * - на email, чтобы не заваливали одного человека;
 * - из браузера, чтобы не перебирали чужие адреса;
 * - с IP, если чистят cookie или шлют запросы скриптом. Здесь порог выше,
 *   потому что за одним IP может сидеть целый дом или офис.
 * Счёт хранится в базе, поэтому перезапуск сервера его не сбросит.
 */
export class CodeLimiter {
  private readonly pauseMs: number;
  private readonly banMs: number;

  constructor(
    private readonly db: Sequelize,
    private readonly config: Config['codes'],
  ) {
    this.pauseMs = config.pauseSeconds * 1000;
    this.banMs = config.banMinutes * 60_000;
  }

  /** Занимает право на одно письмо или бросает 429. */
  take(email: string, { ip, browser }: Requester): Promise<CodeSlot> {
    const { emailLimit, browserLimit, ipLimit } = this.config;
    const rules: Rule[] = [
      { key: `email:${email}`, limit: emailLimit, pause: true },
      { key: `browser:${browser}`, limit: browserLimit, pause: true },
      // Без паузы: сосед по сети не должен ждать чужую минуту
      { key: `ip:${ipKey(ip)}`, limit: ipLimit, pause: false },
    ];
    const keys = rules.map(({ key }) => key);

    return this.db.transaction(async (transaction) => {
      // Порядок всегда один, поэтому запросы не заблокируют друг друга
      for (const key of keys) {
        await this.db.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, {
          bind: [key],
          transaction,
        });
      }
      const rows = await CodeLimit.findAll({
        where: { key: keys },
        transaction,
      });
      const now = Date.now();
      const known = new Map(rows.map((row) => [row.key, row]));

      if (rows.some((row) => Number(row.bannedUntil) > now)) {
        throw tooMany(
          'Вы запросили слишком много кодов. Попробуйте через полчаса',
        );
      }
      const paused = rules.some(
        ({ key, pause }) =>
          pause && Number(known.get(key)?.lastSentAt) + this.pauseMs > now,
      );
      if (paused) throw tooMany('Новый код можно запросить через минуту');

      let banned = false;
      for (const { key, limit } of rules) {
        const row = known.get(key);
        // Отрезок кончился или бан отбыт: считаем заново
        const fresh =
          !row ||
          row.bannedUntil !== null ||
          Number(row.windowStartedAt) + this.banMs <= now;
        const sends = fresh ? 1 : row.sends + 1;
        const ban = sends >= limit;
        banned ||= ban;
        await CodeLimit.upsert(
          {
            key,
            sends,
            lastSentAt: new Date(now),
            windowStartedAt: fresh ? new Date(now) : row.windowStartedAt,
            bannedUntil: ban ? new Date(now + this.banMs) : null,
          },
          { transaction },
        );
      }
      return { keys, retryAfter: (banned ? this.banMs : this.pauseMs) / 1000 };
    });
  }

  /** Письмо не ушло по нашей вине: попытку возвращаем. */
  async giveBack({ keys }: CodeSlot): Promise<void> {
    await CodeLimit.update(
      {
        sends: literal('sends - 1'),
        bannedUntil: null,
        lastSentAt: new Date(Date.now() - this.pauseMs),
      },
      { where: { key: keys } },
    );
  }

  /** Старые счётчики не нужны, и чужие IP дольше не храним. */
  async forgetOld(): Promise<void> {
    const before = new Date(Date.now() - this.banMs - this.pauseMs);
    await CodeLimit.destroy({ where: { lastSentAt: { [Op.lt]: before } } });
  }
}
