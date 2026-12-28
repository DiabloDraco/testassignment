import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { Cipher, isEncryptedFile } from './cipher.js';

const newKey = () => randomBytes(32).toString('hex');

describe('Cipher', () => {
  const cipher = new Cipher(newKey());

  it('возвращает текст и каждый раз шифрует его по-новому', () => {
    for (const text of ['', 'привет 👋', 'enc1:хитрый текст']) {
      const sealed = cipher.encrypt(text);
      expect(sealed).not.toBe(cipher.encrypt(text));
      expect(cipher.decrypt(sealed)).toBe(text);
    }
  });

  it('не открывает чужим ключом и замечает подмену', () => {
    const sealed = cipher.encrypt('секрет');
    expect(() => new Cipher(newKey()).decrypt(sealed)).toThrow();
    const bytes = Buffer.from(sealed.slice(5), 'base64');
    bytes[bytes.length - 1] ^= 1;
    const forged = `enc1:${bytes.toString('base64')}`;
    expect(() => cipher.decrypt(forged)).toThrow();
    expect(() => cipher.decrypt('открытый текст')).toThrow();
  });

  it('читает любой отрезок файла и не принимает обрезанный', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'cipher-'));
    const path = join(directory, 'file');
    const chunk = 64 * 1024;
    const read = (size: number, start?: number, end?: number) =>
      buffer(cipher.decryptFile(path, size, start, end));
    for (const size of [1, chunk - 1, chunk, chunk + 1, 3 * chunk]) {
      const data = randomBytes(size);
      await writeFile(path, Readable.from([data]).pipe(cipher.encryptFile()));
      expect(await isEncryptedFile(path)).toBe(true);
      expect((await read(size)).equals(data)).toBe(true);
      for (const [start, end] of [
        [0, 0],
        [size - 1, size - 1],
        [Math.floor(size / 3), Math.floor((size * 2) / 3)],
      ]) {
        const part = data.subarray(start, end + 1);
        expect((await read(size, start, end)).equals(part)).toBe(true);
      }
    }
    // Ровно один кусок отрезан с конца
    const stored = await readFile(path);
    await writeFile(path, stored.subarray(0, stored.length - chunk - 16));
    await expect(read(2 * chunk)).rejects.toThrow();
    await rm(directory, { recursive: true });
  });
});
