import type { GestureResponderHandlers } from 'react-native';
import { View } from 'react-native';
import type { RecordKind } from '@/services/recorder';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { Icon } from '../ui/icons';

interface Props {
  kind: RecordKind;
  /** Кнопку держат: запись идёт или вот-вот начнётся */
  active: boolean;
  handlers: GestureResponderHandlers;
}

export function RecordButton({ kind, active, handlers }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  return (
    <View
      {...handlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={
        kind === 'voice'
          ? t(
              'Голосовое: удерживайте, чтобы записать, нажмите, чтобы перейти к кружку',
            )
          : t(
              'Кружок: удерживайте, чтобы записать, нажмите, чтобы перейти к голосовому',
            )
      }
      style={[styles.button, active && styles.active]}
    >
      <Icon
        name={kind === 'voice' ? 'mic' : 'circleVideo'}
        size={26}
        color={active ? '#ffffff' : colors.hint}
      />
      {active && (
        <View style={styles.lock} pointerEvents="none">
          <Icon name="lock" size={20} color={colors.hint} />
        </View>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  button: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 27,
    backgroundColor: colors.paper,
    boxShadow: '0 1px 2px #10232f26',
  },
  active: {
    backgroundColor: colors.blue,
    transform: [{ scale: 1.25 }],
  },
  lock: {
    position: 'absolute',
    bottom: 66,
    width: 34,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: colors.paper,
    boxShadow: '0 1px 4px #10232f40',
  },
}));
