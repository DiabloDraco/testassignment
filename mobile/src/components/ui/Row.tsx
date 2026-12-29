import type { ReactNode } from 'react';
import { type GestureResponderEvent, Pressable, View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { Label } from './Label';

interface Props {
  avatar: ReactNode;
  title: string;
  text: string;
  /** Текст цветом акцента: «печатает…» */
  accent?: boolean;
  /** Справа от имени */
  time?: string;
  /** Справа от текста */
  badge?: ReactNode;
  disabled?: boolean;
  onPress: () => void;
  onLongPress?: (event: GestureResponderEvent) => void;
}

/** Строка списка: диалог или человек. */
export function Row({
  avatar,
  title,
  text,
  accent,
  time,
  badge,
  disabled,
  onPress,
  onLongPress,
}: Props) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      android_ripple={{ color: colors.line }}
      style={styles.row}
    >
      {avatar}
      <View style={styles.lines}>
        <View style={styles.line}>
          <Label weight="600" numberOfLines={1} style={styles.grow}>
            {title}
          </Label>
          {time && (
            <Label size={12.5} color={colors.hint}>
              {time}
            </Label>
          )}
        </View>
        <View style={styles.line}>
          <Label
            size={15}
            numberOfLines={1}
            color={accent ? colors.accent : colors.hint}
            style={styles.grow}
          >
            {text}
          </Label>
          {badge}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = createStyles(() => ({
  row: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  lines: { flex: 1, gap: 4 },
  line: { minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
}));
