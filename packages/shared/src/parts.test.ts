import { describe, expect, it } from 'vitest';
import { attachmentParts } from './parts';
import type { Attachment } from './types';

const circle: Attachment = {
  kind: 'circle',
  name: 'Кружок.mp4',
  type: 'video/mp4',
  size: 30,
  duration: 5,
  url: '/api/attachments/1',
};
const parts = [
  { size: 10, duration: 2 },
  { size: 20, duration: 3 },
];

describe('attachmentParts', () => {
  it('обычный файл отдаёт целиком', () => {
    expect(attachmentParts(circle)).toEqual([circle]);
  });

  it('у каждой части свои адрес, имя и размер', () => {
    expect(attachmentParts({ ...circle, parts })).toEqual([
      {
        ...circle,
        ...parts[0],
        name: 'Кружок 1.mp4',
        url: `${circle.url}?part=0`,
      },
      {
        ...circle,
        ...parts[1],
        name: 'Кружок 2.mp4',
        url: `${circle.url}?part=1`,
      },
    ]);
  });

  it('локальный файл на части не делит', () => {
    const local = { ...circle, url: 'file:///a.mp4' };
    expect(attachmentParts({ ...local, parts })).toEqual([local]);
  });
});
