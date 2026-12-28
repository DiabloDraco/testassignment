import { type Language, LANGUAGES } from '@chat/shared';
import type { RecordKind } from './recorder';

export type Theme = 'system' | 'light' | 'dark';
export type Wallpaper = 'green' | 'blue' | 'sunset' | 'violet' | 'plain';

export interface Settings {
  language: Language;
  theme: Theme;
  wallpaper: Wallpaper;
  /** Размер текста сообщений, px */
  textSize: number;
  /** Масштаб всего интерфейса, % */
  scale: number;
  /** false: Enter переносит строку, отправляет Ctrl+Enter */
  sendByEnter: boolean;
  /** Что пишет кнопка записи: её переключают нажатием */
  recordKind: RecordKind;
}

export const TEXT_SIZE = { min: 12, max: 24, step: 1 };
export const SCALE = { min: 80, max: 150, step: 10 };

export const DEFAULT_SETTINGS: Settings = {
  language: 'ru',
  theme: 'system',
  wallpaper: 'green',
  textSize: 16,
  scale: 100,
  sendByEnter: true,
  recordKind: 'voice',
};

const KEY = 'chat.settings';

const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, Number(value) || min));

export function loadSettings(): Settings {
  try {
    const stored = JSON.parse(
      localStorage.getItem(KEY) ?? '{}',
    ) as Partial<Settings>;
    const settings = { ...DEFAULT_SETTINGS, ...stored };
    return {
      ...settings,
      language: LANGUAGES.some(([id]) => id === settings.language)
        ? settings.language
        : DEFAULT_SETTINGS.language,
      textSize: clamp(settings.textSize, TEXT_SIZE),
      scale: clamp(settings.scale, SCALE),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const saveSettings = (settings: Settings) =>
  localStorage.setItem(KEY, JSON.stringify(settings));
