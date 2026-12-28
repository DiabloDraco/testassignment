import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { open } from 'node:fs/promises';
import { Transform } from 'node:stream';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** По этой метке видно, что строка в базе уже зашифрована */
export const TEXT_PREFIX = 'enc1:';

// Файл: метка, соль и куски по 64 КБ, у каждого своя подпись. Поэтому видео
// можно перемотать, не расшифровывая его с начала
const FILE_MARK = Buffer.from('CHATENC1');
const SALT_BYTES = 16;
const HEADER_BYTES = FILE_MARK.length + SALT_BYTES;
const CHUNK_BYTES = 64 * 1024;

/** Шифрует переписку: AES-256-GCM, ключ лежит только в настройках сервера. */
export class Cipher {
  private readonly master: Buffer;
  private readonly textKey: Buffer;

  /** @param key 32 байта в шестнадцатеричной записи */
  constructor(key: string) {
    this.master = Buffer.from(key, 'hex');
    this.textKey = this.derive(Buffer.alloc(0), 'chat-text');
  }

  encrypt(text: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.textKey, iv);
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const sealed = Buffer.concat([iv, cipher.getAuthTag(), body]);
    return TEXT_PREFIX + sealed.toString('base64');
  }

  /** Бросает ошибку, если ключ не тот или данные изменены. */
  decrypt(stored: string): string {
    if (!stored.startsWith(TEXT_PREFIX)) throw new Error('Не зашифровано');
    const sealed = Buffer.from(stored.slice(TEXT_PREFIX.length), 'base64');
    const body = IV_BYTES + TAG_BYTES;
    const decipher = createDecipheriv(
      ALGORITHM,
      this.textKey,
      sealed.subarray(0, IV_BYTES),
      { authTagLength: TAG_BYTES },
    );
    decipher.setAuthTag(sealed.subarray(IV_BYTES, body));
    return Buffer.concat([
      decipher.update(sealed.subarray(body)),
      decipher.final(),
    ]).toString('utf8');
  }

  /** Шифрует файл на лету, не собирая его в памяти. */
  encryptFile(): Transform {
    const salt = randomBytes(SALT_BYTES);
    const key = this.derive(salt, 'chat-file');
    let pending = Buffer.alloc(0);
    let index = 0;
    const seal = (chunk: Buffer, last: boolean) => {
      const cipher = createCipheriv(ALGORITHM, key, chunkIv(index++, last));
      const body = Buffer.concat([cipher.update(chunk), cipher.final()]);
      return Buffer.concat([body, cipher.getAuthTag()]);
    };
    const stream = new Transform({
      transform(data: Buffer, _encoding, done) {
        pending = Buffer.concat([pending, data]);
        // Последний кусок помечен особо, поэтому полный кусок держим,
        // пока не станет ясно, что за ним есть ещё данные
        while (pending.length > CHUNK_BYTES) {
          this.push(seal(pending.subarray(0, CHUNK_BYTES), false));
          pending = pending.subarray(CHUNK_BYTES);
        }
        done();
      },
      flush(done) {
        done(null, seal(pending, true));
      },
    });
    stream.push(Buffer.concat([FILE_MARK, salt]));
    return stream;
  }

  /**
   * Читает из зашифрованного файла байты с start по end включительно.
   * @param size размер исходного файла
   */
  async *decryptFile(
    path: string,
    size: number,
    start = 0,
    end = size - 1,
  ): AsyncGenerator<Buffer> {
    const file = await open(path);
    try {
      const read = async (length: number, position: number) => {
        const buffer = Buffer.alloc(length);
        const { bytesRead } = await file.read(buffer, 0, length, position);
        if (bytesRead !== length) throw new Error('Файл обрезан');
        return buffer;
      };
      const header = await read(HEADER_BYTES, 0);
      if (!header.subarray(0, FILE_MARK.length).equals(FILE_MARK)) {
        throw new Error('Не зашифровано');
      }
      const key = this.derive(header.subarray(FILE_MARK.length), 'chat-file');
      const last = Math.ceil(size / CHUNK_BYTES) - 1;
      const final = Math.floor(end / CHUNK_BYTES);
      for (let i = Math.floor(start / CHUNK_BYTES); i <= final; i++) {
        const from = i * CHUNK_BYTES;
        const length = Math.min(CHUNK_BYTES, size - from);
        const sealed = await read(
          length + TAG_BYTES,
          HEADER_BYTES + i * (CHUNK_BYTES + TAG_BYTES),
        );
        const decipher = createDecipheriv(
          ALGORITHM,
          key,
          chunkIv(i, i === last),
          { authTagLength: TAG_BYTES },
        );
        decipher.setAuthTag(sealed.subarray(length));
        const chunk = Buffer.concat([
          decipher.update(sealed.subarray(0, length)),
          decipher.final(),
        ]);
        yield chunk.subarray(Math.max(start - from, 0), end - from + 1);
      }
    } finally {
      await file.close();
    }
  }

  /** У каждого файла свой ключ: он выводится из общего и соли файла. */
  private derive(salt: Buffer, purpose: string): Buffer {
    return Buffer.from(hkdfSync('sha256', this.master, salt, purpose, 32));
  }
}

/** Начинается ли файл с нашей метки. */
export async function isEncryptedFile(path: string): Promise<boolean> {
  const file = await open(path);
  try {
    const mark = Buffer.alloc(FILE_MARK.length);
    await file.read(mark, 0, mark.length, 0);
    return mark.equals(FILE_MARK);
  } finally {
    await file.close();
  }
}

/** Номер куска и признак последнего: куски не переставить и не отрезать. */
function chunkIv(index: number, last: boolean): Buffer {
  const iv = Buffer.alloc(IV_BYTES);
  iv.writeUInt32BE(index, 0);
  iv[IV_BYTES - 1] = last ? 1 : 0;
  return iv;
}
