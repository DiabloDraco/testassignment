import { badRequest } from './http-error.js';

export const MAX_AVATAR_BYTES = 512 * 1024;
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Тип картинки по первым байтам файла. Заголовку Content-Type верить нельзя:
 * под видом фото можно прислать, например, HTML.
 */
export function detectImageType(data: Buffer): string | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return 'image/jpeg';
  }
  if (data.subarray(0, 8).toString('latin1') === '\x89PNG\r\n\x1a\n') {
    return 'image/png';
  }
  if (
    data.subarray(0, 4).toString('latin1') === 'RIFF' &&
    data.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/** Проверяет присланное фото. */
export function readImage(data: unknown): { type: string; data: Buffer } {
  const type = Buffer.isBuffer(data) ? detectImageType(data) : null;
  if (!type) throw badRequest('Нужна картинка JPEG, PNG или WebP');
  return { type, data: data as Buffer };
}
