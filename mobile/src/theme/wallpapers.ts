import type { Wallpaper } from '@/services/settings-storage';

export type Gradient = readonly [string, string, string, string];

/** Где на диагонали стоит каждый из четырёх цветов */
export const GRADIENT_STOPS = [0, 0.45, 0.75, 1] as const;

const GRADIENTS: Record<Wallpaper, { light: Gradient; dark: Gradient }> = {
  green: {
    light: ['#dbddbb', '#8fc09a', '#d5d88d', '#88b884'],
    dark: ['#14261f', '#0f1b1a', '#1f2a1a', '#12241b'],
  },
  blue: {
    light: ['#d3e8f5', '#8fbfe0', '#b9dbe8', '#7fb2d9'],
    dark: ['#12283b', '#0e1a26', '#16303f', '#0f2233'],
  },
  sunset: {
    light: ['#fbe3c0', '#f0b08f', '#f6cf9c', '#e69a92'],
    dark: ['#38241a', '#21161a', '#3a2a1c', '#2d181c'],
  },
  violet: {
    light: ['#e6dcf5', '#b9a5e0', '#dcc3e8', '#a294d6'],
    dark: ['#271f3d', '#171428', '#2f2240', '#1c1833'],
  },
  plain: {
    light: ['#dfe5ea', '#dfe5ea', '#dfe5ea', '#dfe5ea'],
    dark: ['#0e1621', '#0e1621', '#0e1621', '#0e1621'],
  },
};

export const gradientOf = (wallpaper: Wallpaper, dark: boolean): Gradient =>
  GRADIENTS[wallpaper][dark ? 'dark' : 'light'];

export const hasPattern = (wallpaper: Wallpaper) => wallpaper !== 'plain';
