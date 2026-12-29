import { setLanguage, t } from '@chat/shared';
import * as SystemUI from 'expo-system-ui';
import { Appearance } from 'react-native';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from '@/services/settings-storage';
import { DARK, LIGHT } from '@/theme/palette';
import { createStore } from './create-store';

const store = createStore(loadSettings());

const isDark = ({ theme }: Settings) =>
  theme === 'dark' ||
  (theme === 'system' && Appearance.getColorScheme() === 'dark');

/** Язык для надписей и тема для того, что рисует сама система. */
function apply(): void {
  const settings = store.get();
  setLanguage(settings.language);
  Appearance.setColorScheme(
    settings.theme === 'system' ? 'unspecified' : settings.theme,
  );
  const { paper } = isDark(settings) ? DARK : LIGHT;
  SystemUI.setBackgroundColorAsync(paper).catch(() => undefined);
}

apply();
// Новый объект: иначе подписчики не узнают, что сменилась тема системы
Appearance.addChangeListener(() => store.set({ ...store.get() }));

export function changeSettings(patch: Partial<Settings>): void {
  const next = { ...store.get(), ...patch };
  saveSettings(next);
  // Язык меняем до перерисовки, а тему после: система сообщит о ней сама
  setLanguage(next.language);
  store.set(next);
  apply();
}

/** Возвращает оформление. Язык и вид записи к нему не относятся. */
export function resetSettings(): void {
  const { language, recordKind } = store.get();
  changeSettings({ ...DEFAULT_SETTINGS, language, recordKind });
}

export const useSettings = () => store.useValue((settings) => settings);

/** Тёмное ли оформление сейчас, с учётом темы системы */
export const useDarkTheme = () => store.useValue(isDark);

/** Перевод надписей. Компонент перерисуется, когда сменят язык. */
export function useT(): typeof t {
  store.useValue(({ language }) => language);
  return t;
}
