import { createTransport, type Transporter } from 'nodemailer';
import type { Config } from '../config/config.js';
import { unavailable } from '../utils/http-error.js';
import { logger } from '../utils/logger.js';
import type { Letter } from '../utils/code-letter.js';

/** Клиент ждёт ответа 10 секунд, поэтому почтовый сервер ждём меньше */
const TIMEOUT_MS = 4_000;

export class MailService {
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor({ host, port, user, password, from }: Config['mail']) {
    this.from = from;
    this.transport =
      host && user && password
        ? createTransport({
            host,
            port,
            // 465: шифрование сразу, на остальных портах требуем STARTTLS
            secure: port === 465,
            requireTLS: true,
            auth: { user, pass: password },
            connectionTimeout: TIMEOUT_MS,
            greetingTimeout: TIMEOUT_MS,
            socketTimeout: TIMEOUT_MS * 2,
          })
        : null;
  }

  /** false: почта не настроена, и письма печатаются в журнал сервера */
  get configured(): boolean {
    return this.transport !== null;
  }

  /** Сразу пишет в журнал, принимает ли почтовый сервер пароль. */
  check(): void {
    if (!this.transport) {
      logger.warn(
        'Почта не настроена: коды регистрации будут здесь, в журнале. Заполните SMTP_* в server/.env',
      );
      return;
    }
    this.transport.verify().then(
      () => logger.info('Почта подключена'),
      (error: Error) => logger.error(`Почта не подключилась: ${error.message}`),
    );
  }

  async send(to: string, letter: Letter): Promise<void> {
    if (!this.transport) {
      logger.warn(`Письмо для ${to}: ${letter.subject}`);
      return;
    }
    try {
      await this.transport.sendMail({
        from: { name: 'Chat', address: this.from },
        to: { name: '', address: to },
        ...letter,
      });
    } catch (error) {
      logger.error(`Письмо не ушло: ${(error as Error).message}`);
      throw unavailable(
        'Не удалось отправить письмо. Проверьте адрес и попробуйте ещё раз',
      );
    }
  }
}
