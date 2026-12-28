import { resolve } from 'node:path';

type Env = Record<string, string | undefined>;

export type Config = ReturnType<typeof readConfig>;

/** Все настройки сервера в одном месте. Что они значат, написано в .env.example. */
export function readConfig(env: Env) {
  const required = (name: string) => {
    const value = env[name];
    if (!value) throw new Error(`Не задана настройка ${name}`);
    return value;
  };
  const number = (name: string, fallback: number) =>
    Number(env[name]) || fallback;

  const encryptionKey = required('ENCRYPTION_KEY');
  if (!/^[0-9a-f]{64}$/i.test(encryptionKey)) {
    throw new Error(
      'ENCRYPTION_KEY: нужны 64 шестнадцатеричных символа, openssl rand -hex 32',
    );
  }

  return {
    encryptionKey,
    databaseUrl: required('DATABASE_URL'),
    // 0.0.0.0, чтобы телефон в той же сети мог достучаться до сервера
    host: env.HOST || '0.0.0.0',
    port: number('PORT', 3000),
    corsOrigins: (env.CORS_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim()),
    trustProxy: env.TRUST_PROXY || 'loopback',
    uploadsDir: resolve(env.UPLOADS_DIR || 'uploads'),
    jwt: {
      secret: required('JWT_SECRET'),
      expiresIn: env.JWT_EXPIRES_IN || '7d',
    },
    codes: {
      pauseSeconds: number('CODE_PAUSE_SECONDS', 60),
      banMinutes: number('CODE_BAN_MINUTES', 30),
      emailLimit: number('CODE_EMAIL_LIMIT', 3),
      browserLimit: number('CODE_BROWSER_LIMIT', 3),
      ipLimit: number('CODE_IP_LIMIT', 10),
    },
    mail: {
      host: env.SMTP_HOST,
      port: number('SMTP_PORT', 465),
      user: env.SMTP_USER,
      password: env.SMTP_PASSWORD,
      from: env.MAIL_FROM || env.SMTP_USER || '',
    },
  };
}
