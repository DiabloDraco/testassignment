import Svg, { Path } from 'react-native-svg';
import { circle, rect } from '@/utils/svg-path';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  send: 'M12 19V5M5.5 11.5L12 5l6.5 6.5',
  eye: `M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z${circle(12, 12, 3)}`,
  eyeCrossed: `M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z${circle(12, 12, 3)}M4 20L20 4`,
  logo: 'M12 4c-5 0-9 3.4-9 7.6 0 2.4 1.3 4.5 3.3 5.9-.1 1-.6 2-1.4 2.9 1.7-.1 3.2-.7 4.4-1.6.9.2 1.8.3 2.7.3 5 0 9-3.3 9-7.5S17 4 12 4z',
  search: `${circle(11, 11, 6.5)}M16 16l4.5 4.5`,
  signOut:
    'M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10M15.5 8l4 4-4 4M19 12H10',
  people: `${circle(9, 8.5, 3.5)}M2.5 19c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 13.9c2.2.7 3.6 2.5 4 5.1`,
  settings: `M4 7h9M19 7h1M4 17h1M11 17h9${circle(16, 7, 2.5)}${circle(8, 17, 2.5)}`,
  pencil: 'M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5',
  brush: `${circle(12, 12, 8.5)}M12 3.5v17M12 8l6.5-2M12 13h8.4M12 18l5.5.5`,
  folder:
    'M3.5 7a2 2 0 0 1 2-2h3.7l2 2.5h7.3a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
  camera: `M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z${circle(12, 12.5, 3.5)}`,
  trash: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 10.5v5.5M14 10.5v5.5',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 6.5h16M4 12h16M4 17.5h16',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
  clip: 'M19.5 11.5l-7.6 7.6a4.7 4.7 0 0 1-6.7-6.7l8-8a3.2 3.2 0 0 1 4.5 4.5l-7.9 7.9a1.6 1.6 0 0 1-2.3-2.3l7.2-7.2',
  mic: `${rect(9, 3, 6, 11, 3)}M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3`,
  file: 'M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9zM13.5 3.5V9H19',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 6v12M15.5 6v12',
  close: 'M6 6l12 12M18 6L6 18',
  down: 'M6 9.5l6 6 6-6',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14',
  bookmark: 'M7 4.5h10a1 1 0 0 1 1 1V20l-6-4.5L6 20V5.5a1 1 0 0 1 1-1z',
  copy: `${rect(8.5, 8.5, 11, 11, 2)}M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2`,
  flipCamera:
    'M4 9.5A8.5 8.5 0 0 1 19 7.5M20 14.5A8.5 8.5 0 0 1 5 16.5M19.5 3.5v4h-4M4.5 20.5v-4h4',
  retry: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15',
  forward: 'M13.5 5.5 20 12l-6.5 6.5V14.5C9 14.5 6 16 4 19c.5-5 3.5-9 9.5-9.5z',
  reply: 'M10.5 5.5 4 12l6.5 6.5v-4c4.5 0 7.5 1.5 9.5 4.5-.5-5-3.5-9-9.5-9.5z',
  circleVideo: `${circle(12, 12, 8.5)}${circle(12, 12, 3.5)}`,
  muted: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  lock: `${rect(6, 11, 12, 8.5, 2)}M8.5 11V8a3.5 3.5 0 0 1 7 0v3`,
  globe: `${circle(12, 12, 8.5)}M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17`,
  mail: 'M5 5h14a2 2 0 0 1 2 2v.4l-9 5.4-9-5.4V7a2 2 0 0 1 2-2zm-2 4.7V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.7l-9 5.4z',
  check: 'M2.5 12.5l4.5 4.5L17 7M12 16l1 1L23 7',
  done: 'M5 12.5l4.5 4.5L19 7.5',
};

export type IconName = keyof typeof PATHS;

interface Props {
  name: IconName;
  color: string;
  size?: number;
  strokeWidth?: number;
  /** Залить фигуру целиком, а не обвести */
  filled?: boolean;
}

/** Надписи у кнопок свои, поэтому программам чтения с экрана иконка не нужна. */
export function Icon({
  name,
  color,
  size = 24,
  strokeWidth = 1.8,
  filled = false,
}: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Path
        d={PATHS[name]}
        fill={filled ? color : 'none'}
        stroke={filled ? 'none' : color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
