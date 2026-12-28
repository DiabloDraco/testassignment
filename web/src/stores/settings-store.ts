import { setLanguage, t } from '@chat/shared';
import { useSyncExternalStore } from 'react';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from '../services/settings-storage';

let settings = loadSettings();
const listeners = new Set<() => void>();
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

const isDark = () =>
  settings.theme === 'dark' ||
  (settings.theme === 'system' && systemDark.matches);

/** Язык и оформление. Само оформление живёт в CSS: туда передаём значения. */
function apply(): void {
  const { language, wallpaper, textSize, scale } = settings;
  const root = document.documentElement;
  setLanguage(language);
  root.lang = language;
  document.title = t('Чат');
  root.dataset.theme = isDark() ? 'dark' : 'light';
  root.dataset.wallpaper = wallpaper;
  root.style.setProperty('--message-size', `${textSize}px`);
  root.style.setProperty('--scale', String(scale / 100));
}

function update(): void {
  apply();
  listeners.forEach((listener) => listener());
}

apply();
systemDark.addEventListener('change', update);

export function changeSettings(patch: Partial<Settings>): void {
  settings = { ...settings, ...patch };
  saveSettings(settings);
  update();
}

/** Возвращает оформление. Язык и вид записи к нему не относятся. */
export function resetSettings(): void {
  const { language, recordKind } = settings;
  changeSettings({ ...DEFAULT_SETTINGS, language, recordKind });
}

const getSettings = () => settings;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSettings = () => useSyncExternalStore(subscribe, getSettings);

/** Тёмное ли оформление сейчас, с учётом темы системы */
export const useDarkTheme = () => useSyncExternalStore(subscribe, isDark);

const getCurrentLanguage = () => settings.language;

/** Перевод надписей. Компонент перерисуется, когда сменят язык. */
export function useT(): typeof t {
  useSyncExternalStore(subscribe, getCurrentLanguage);
  return t;
}
