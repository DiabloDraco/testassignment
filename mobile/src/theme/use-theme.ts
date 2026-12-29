import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { useDarkTheme } from '@/stores/settings-store';
import { DARK, LIGHT, type Palette } from './palette';

export const useColors = (): Palette => (useDarkTheme() ? DARK : LIGHT);

type Styles = Record<string, ViewStyle | TextStyle>;

/**
 * Стили, которые зависят от темы. Создаются по разу на светлую и тёмную,
 * а не при каждой отрисовке.
 */
export function createStyles<T extends Styles>(
  factory: (colors: Palette) => T & Styles,
): () => T {
  let light: T | undefined;
  let dark: T | undefined;
  return function useStyles() {
    return useDarkTheme()
      ? (dark ??= StyleSheet.create(factory(DARK)))
      : (light ??= StyleSheet.create(factory(LIGHT)));
  };
}
