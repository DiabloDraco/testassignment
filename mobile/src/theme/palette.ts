export interface Palette {
  /** blue закрашивает, accent пишет: в тёмной теме это разные цвета */
  blue: string;
  accent: string;
  accentSoft: string;
  text: string;
  hint: string;
  line: string;
  hover: string;
  paper: string;
  notice: string;
  mine: string;
  mineMeta: string;
  mineSoft: string;
  theirs: string;
  danger: string;
  online: string;
  /** Затемнение под окнами и плашки поверх фото */
  shade: string;
  onBlue: string;
}

export const LIGHT: Palette = {
  blue: '#3390ec',
  accent: '#3390ec',
  accentSoft: '#3390ec1a',
  text: '#000000',
  hint: '#707579',
  line: '#dadce0',
  hover: '#f4f4f5',
  paper: '#ffffff',
  notice: '#fff4d6',
  mine: '#eeffde',
  mineMeta: '#45a143',
  mineSoft: '#45a14324',
  theirs: '#ffffff',
  danger: '#d93025',
  online: '#0ac630',
  shade: '#00000080',
  onBlue: '#ffffff',
};

export const DARK: Palette = {
  blue: '#3a7fc4',
  accent: '#6ab3f3',
  accentSoft: '#6ab3f31f',
  text: '#f5f5f5',
  hint: '#8c9dae',
  line: '#2f3d4c',
  hover: '#202b36',
  paper: '#17212b',
  notice: '#4a3b12',
  mine: '#2b5278',
  mineMeta: '#9cc4ea',
  mineSoft: '#9cc4ea24',
  theirs: '#1d2a37',
  danger: '#ff7b74',
  online: '#0ac630',
  shade: '#00000080',
  onBlue: '#ffffff',
};
