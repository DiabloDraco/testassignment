import { useState } from 'react';
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
} from 'react-native';

interface Range {
  min: number;
  max: number;
  step: number;
}

export interface SeekOptions {
  range: Range;
  value: number;
  onChange: (value: number) => void;
}

/** Выбор значения пальцем вдоль полосы. Отдаёт свойства для самой полосы. */
export function useSeek({ range, value, onChange }: SeekOptions) {
  const { min, max, step } = range;
  const [width, setWidth] = useState(0);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const seek = ({ nativeEvent }: GestureResponderEvent) => {
    if (!width || max <= min) return;
    const raw = min + (nativeEvent.locationX / width) * (max - min);
    const next = clamp(min + Math.round((raw - min) / step) * step);
    if (next !== value) onChange(next);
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
      onResponderGrant: seek,
      onResponderMove: seek,
    } as const,
  };
}
