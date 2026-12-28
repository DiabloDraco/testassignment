import { describe, expect, it } from 'vitest';
import {
  formatDay,
  formatDuration,
  formatListTime,
  formatPresence,
  formatSize,
  initials,
  messagePreview,
} from './format';
import type { Attachment } from './types';

const now = new Date(2026, 4, 10, 12, 0);
const at = (year: number, month: number, day: number, hours = 0, minutes = 0) =>
  new Date(year, month, day, hours, minutes).toISOString();

describe('даты', () => {
  it('считает дни по календарю, а не по 24 часам', () => {
    expect(formatDay(at(2026, 4, 10, 0, 5), now)).toBe('Сегодня');
    expect(formatDay(at(2026, 4, 9, 23, 55), now)).toBe('Вчера');
    expect(formatDay(at(2026, 4, 1), now)).toBe('1 мая');
    expect(formatListTime(at(2026, 4, 10, 9, 7), now)).toBe('09:07');
  });

  it('описывает присутствие', () => {
    expect(formatPresence({ online: true, lastSeenAt: null }, now)).toBe(
      'в сети',
    );
    expect(
      formatPresence(
        { online: false, lastSeenAt: at(2026, 4, 9, 21, 30) },
        now,
      ),
    ).toBe('в сети вчера в 21:30');
  });
});

it('берёт инициалы', () => {
  expect(initials('  Анна  Мария Петрова')).toBe('АМ');
  expect(initials('bob')).toBe('B');
});

describe('вложения', () => {
  const attachment = (kind: Attachment['kind']): Attachment => ({
    kind,
    name: 'отчёт.pdf',
    type: '',
    size: 1,
    url: '',
  });

  it('описывает сообщение одной строкой', () => {
    expect(messagePreview({ text: 'привет', attachment: null })).toBe('привет');
    expect(messagePreview({ text: '', attachment: attachment('image') })).toBe(
      'Фото',
    );
    expect(
      messagePreview({ text: 'смотри', attachment: attachment('file') }),
    ).toBe('отчёт.pdf: смотри');
  });

  it('пишет длительность и размер', () => {
    expect(formatDuration(65.9)).toBe('1:05');
    expect(formatSize(1536)).toBe('1,5 КБ');
    expect(formatSize(100 * 1024 * 1024)).toBe('100 МБ');
  });
});
