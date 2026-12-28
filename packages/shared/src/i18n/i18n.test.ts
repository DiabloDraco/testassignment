import { afterEach, describe, expect, it } from 'vitest';
import {
  formatDay,
  formatPresence,
  formatSize,
  messagePreview,
} from '../format';
import { dictionary } from './dictionary';
import { setLanguage, t, translateError } from './index';

const now = new Date(2026, 4, 10, 12, 0);
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

afterEach(() => setLanguage('ru'));

describe('переводы', () => {
  it('во всех языках одни и те же подстановки', () => {
    for (const [phrase, texts] of Object.entries(dictionary)) {
      for (const text of texts) {
        expect(text.trim(), phrase).not.toBe('');
        expect(placeholders(text), phrase).toEqual(placeholders(phrase));
      }
    }
  });

  it('переводит надписи и ответы сервера', () => {
    expect(t('Файлы: {count}', { count: 3 })).toBe('Файлы: 3');
    setLanguage('en');
    expect(t('Файлы: {count}', { count: 3 })).toBe('Files: 3');
    expect(translateError('Этот логин уже занят')).toBe(
      'This username is taken',
    );
    expect(translateError('toString')).toBe('toString');
    setLanguage('uz');
    expect(t('Настройки')).toBe('Sozlamalar');
  });

  it('переводит даты, присутствие и размеры', () => {
    const day = new Date(2026, 4, 1, 21, 30).toISOString();
    const photo = { kind: 'image', name: '', type: '', size: 1, url: '' };
    setLanguage('en');
    expect(formatDay(day, now)).toBe('1 May');
    expect(formatPresence({ online: false, lastSeenAt: day }, now)).toBe(
      'last seen 1 May',
    );
    expect(formatSize(1536)).toBe('1.5 KB');
    expect(
      messagePreview({ text: '', attachment: { ...photo, kind: 'image' } }),
    ).toBe('Photo');
    setLanguage('uz');
    expect(formatDay(day, now)).toBe('1-may');
  });
});
