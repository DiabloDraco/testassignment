import { detectImageType } from './image-type.js';

describe('detectImageType', () => {
  it('узнаёт картинки по содержимому', () => {
    const png = Buffer.from('\x89PNG\r\n\x1a\nrest', 'latin1');
    expect(detectImageType(png)).toBe('image/png');
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      'image/jpeg',
    );
    expect(detectImageType(Buffer.from('RIFF1234WEBPVP8 '))).toBe('image/webp');
  });

  it('не принимает остальное', () => {
    expect(detectImageType(Buffer.from('<svg onload="x()">'))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});
