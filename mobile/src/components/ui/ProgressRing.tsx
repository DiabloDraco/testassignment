import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface Props {
  size: number;
  /** Доля от 0 до 1 */
  progress: number;
  width?: number;
  inset?: number;
  color?: string;
}

/** Кольцо, которое заполняется по часовой стрелке сверху. */
export function ProgressRing({
  size,
  progress,
  width = 3,
  inset = 4,
  color = '#ffffff',
}: Props) {
  const radius = size / 2 - inset - width / 2;
  const length = 2 * Math.PI * radius;
  return (
    <Svg
      width={size}
      height={size}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={[length, length]}
        strokeDashoffset={length * (1 - Math.min(1, Math.max(0, progress)))}
        // Отсчёт идёт сверху, а не справа
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}
