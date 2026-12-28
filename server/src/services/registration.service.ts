import { randomInt } from 'node:crypto';
import { literal, Op } from 'sequelize';
import { Registration } from '../models/index.js';
import type { User } from '../models/index.js';
import { badRequest } from '../utils/http-error.js';
import { codeLetter, type LetterLanguage } from '../utils/code-letter.js';
import type { MailService } from './mail.service.js';
import type { UsersService } from './users.service.js';
import type {
  ConfirmDto,
  RegisterDto,
  ResendDto,
} from '../schemas/auth.schema.js';
import type {
  CodeLimiter,
  CodeSlot,
  Requester,
} from './code-limiter.service.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

/** Анкета принята, ждём код из письма. */
export interface PendingRegistration {
  id: string;
  email: string;
  /** false: почта не настроена, код напечатан в журнале сервера */
  mailed: boolean;
  /** Через сколько секунд можно попросить новый код */
  retryAfter: number;
}

/**
 * Регистрация в два шага: анкета и код из письма. Код привязан к id анкеты,
 * поэтому чужая анкета с той же почтой не подменит пароль.
 */
export class RegistrationService {
  constructor(
    private readonly users: UsersService,
    private readonly mail: Pick<MailService, 'configured' | 'send'>,
    private readonly limiter: CodeLimiter,
  ) {}

  async start(dto: RegisterDto, from: Requester): Promise<PendingRegistration> {
    await this.users.assertFree(dto.username, dto.email);
    const slot = await this.limiter.take(dto.email, from);
    const code = createCode();
    const [passwordHash, codeHash] = await Promise.all([
      hashPassword(dto.password),
      hashPassword(code),
    ]);
    await this.limiter.forgetOld();
    await Registration.destroy({
      where: { sentAt: { [Op.lt]: ago(FORGET_AFTER_MS) } },
    });
    const { id } = await Registration.create({
      email: dto.email,
      username: dto.username,
      displayName: dto.displayName,
      passwordHash,
      codeHash,
    });
    return this.deliver(id, dto.email, code, slot, dto.language);
  }

  async resend(
    { id, language }: ResendDto,
    from: Requester,
  ): Promise<PendingRegistration> {
    const registration = await Registration.findByPk(id);
    if (!registration) throw badRequest('Начните регистрацию заново');
    const { email } = registration;
    const slot = await this.limiter.take(email, from);
    const code = createCode();
    await registration.update({
      codeHash: await hashPassword(code),
      attempts: 0,
      sentAt: new Date(),
    });
    return this.deliver(id, email, code, slot, language);
  }

  async confirm({ id, code }: ConfirmDto): Promise<User> {
    // Попытку засчитываем до проверки: параллельные запросы не обойдут предел
    const [, [registration]] = await Registration.update(
      { attempts: literal('attempts + 1') },
      {
        where: {
          id,
          attempts: { [Op.lt]: MAX_ATTEMPTS },
          sentAt: { [Op.gt]: ago(CODE_LIFETIME_MS) },
        },
        returning: true,
      },
    );
    if (!registration) {
      throw badRequest('Код больше не действует. Запросите новый');
    }
    if (!(await verifyPassword(code, registration.codeHash))) {
      throw badRequest('Неверный код');
    }
    const { email, username, displayName, passwordHash } = registration;
    const user = await this.users.create({
      email,
      username,
      displayName,
      passwordHash,
    });
    await Registration.destroy({ where: { email } });
    return user;
  }

  private async deliver(
    id: string,
    email: string,
    code: string,
    slot: CodeSlot,
    language: LetterLanguage = 'ru',
  ): Promise<PendingRegistration> {
    try {
      await this.mail.send(email, codeLetter(code, language));
    } catch (error) {
      await this.limiter.giveBack(slot);
      throw error;
    }
    return {
      id,
      email,
      mailed: this.mail.configured,
      retryAfter: slot.retryAfter,
    };
  }
}

const ago = (ms: number) => new Date(Date.now() - ms);

const createCode = () => String(randomInt(1_000_000)).padStart(6, '0');
