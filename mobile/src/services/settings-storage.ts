import { type Language, LANGUAGES } from '@chat/shared';
import type { RecordKind } from './recorder';
import { readJson, writeItem } from './storage';

export type Theme = 'system' | 'light' | 'dark';
export type Wallpaper = 'green' | 'blue' | 'sunset' | 'violet' | 'plain';

export interface Settings {
  language: Language;
  theme: Theme;
  wallpaper: Wallpaper;
  /** Размер текста сообщений */
  textSize: number;
  /** Что пишет кнопка записи: её переключают нажатием */
  recordKind: RecordKind;
}

export const TEXT_SIZE = { min: 12, max: 24, step: 1 };

export const DEFAULT_SETTINGS: Settings = {
  language: 'ru',
  theme: 'system',
  wallpaper: 'green',
  textSize: 16,
  recordKind: 'voice',
};

const KEY = 'chat.settings';

export function loadSettings(): Settings {
  const settings = { ...DEFAULT_SETTINGS, ...readJson<Partial<Settings>>(KEY) };
  const { min, max } = TEXT_SIZE;
  return {
    ...settings,
    language: LANGUAGES.some(([id]) => id === settings.language)
      ? settings.language
      : DEFAULT_SETTINGS.language,
    textSize: Math.min(max, Math.max(min, Number(settings.textSize) || min)),
  };
}

export const saveSettings = (settings: Settings) =>
  writeItem(KEY, JSON.stringify(settings));
