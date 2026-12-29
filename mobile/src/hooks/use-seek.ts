import { useEffect, useRef, useState } from 'react';
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
} from 'react-native';

const LONG_PRESS_MS = 500;
/** Палец сдвинулся дальше: это уже перемотка */
const STILL_DISTANCE = 8;

interface Range {
  min: number;
  max: number;
  step: number;
}

export interface SeekOptions {
  range: Range;
  value: number;
  onChange: (value: number) => void;
  /** Держат палец на месте */
  onLongPress?: (event: GestureResponderEvent) => void;
}

/** Выбор значения пальцем вдоль полосы. Отдаёт свойства для самой полосы. */
export function useSeek({ range, value, onChange, onLongPress }: SeekOptions) {
  const { min, max, step } = range;
  const [width, setWidth] = useState(0);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const seek = ({ nativeEvent }: GestureResponderEvent) => {
    if (!width || max <= min) return;
    const raw = min + (nativeEvent.locationX / width) * (max - min);
    const next = clamp(min + Math.round((raw - min) / step) * step);
    if (next !== value) onChange(next);
  };

  const startX = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const forget = () => clearTimeout(timer.current);
  useEffect(() => forget, []);

  const press = (event: GestureResponderEvent) => {
    startX.current = event.nativeEvent.pageX;
    if (onLongPress)
      timer.current = setTimeout(() => onLongPress(event), LONG_PRESS_MS);
    seek(event);
  };

  const move = (event: GestureResponderEvent) => {
    if (Math.abs(event.nativeEvent.pageX - startX.current) > STILL_DISTANCE)
      forget();
    seek(event);
  };

  return {
    share: max > min ? (value - min) / (max - min) : 0,
    seekProps: {
      accessible: true,
      accessibilityRole: 'adjustable',
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
        // Десятая часть полосы, но не меньше шага
        const jump = Math.max(step, (max - min) / 10);
        const sign = nativeEvent.actionName === 'increment' ? 1 : -1;
        onChange(clamp(value + sign * jump));
      },
      onLayout: (event: { nativeEvent: { layout: { width: number } } }) =>
        setWidth(event.nativeEvent.layout.width),
      onStartShouldSetResponder: () => true,
      onResponderTerminationRequest: () => false,
      onResponderGrant: press,
      onResponderMove: move,
      onResponderRelease: forget,
      onResponderTerminate: forget,
    } as const,
  };
}
