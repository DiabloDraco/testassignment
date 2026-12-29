import { normalizeInfo } from './media-type.js';

describe('normalizeInfo', () => {
  it('оставляет известные типы и убирает параметры', () => {
    const voice = {
      kind: 'voice' as const,
      name: 'голос',
      type: 'audio/webm;codecs=opus',
      duration: 3,
    };
    expect(normalizeInfo(voice)).toEqual({ ...voice, type: 'audio/webm' });
  });

  it('кружок принимает только видео', () => {
    const circle = { kind: 'circle' as const, name: 'x', duration: 5 };
    const type = 'video/mp4;codecs=avc1.42E01E,mp4a.40.2';
    expect(normalizeInfo({ ...circle, type })).toEqual({
      ...circle,
      type: 'video/mp4',
    });
    expect(normalizeInfo({ ...circle, type: 'audio/mp4' }).kind).toBe('file');
  });

  it('части бывают только у кружка', () => {
    const parts = [
      { size: 1, duration: 1 },
      { size: 2, duration: 1 },
    ];
    const video = { name: 'x', type: 'video/mp4', parts };
    expect(normalizeInfo({ ...video, kind: 'circle' })).toEqual({
      ...video,
      kind: 'circle',
    });
    expect(normalizeInfo({ ...video, kind: 'video' })).not.toHaveProperty(
      'parts',
    );
  });

  it('чистит имя, которое не сохранить в базу', () => {
    const info = { kind: 'file' as const, name: 'а\u0000б\ud800', type: '' };
    expect(normalizeInfo(info).name).toBe('аб');
  });

  it('всё опасное и неизвестное превращает в обычный файл', () => {
    for (const type of ['image/svg+xml', 'text/html', 'video/mp4']) {
      expect(
        normalizeInfo({ kind: 'image', name: 'x', type, width: 5 }),
      ).toEqual({ kind: 'file', name: 'x', type: 'application/octet-stream' });
    }
  });
});
