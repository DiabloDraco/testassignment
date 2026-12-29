import { Pressable, View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { Icon, type IconName } from '../ui/icons';
import { Label } from '../ui/Label';

interface Props {
  icon: IconName;
  label: string;
  note?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Задан: справа переключатель */
  checked?: boolean;
  onPress: () => void;
}

export function MenuRow({
  icon,
  label,
  note,
  danger,
  disabled,
  checked,
  onPress,
}: Props) {
  const colors = useColors();
  const styles = useStyles();
  const isSwitch = checked !== undefined;
  return (
    <Pressable
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={{ disabled, checked }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.line }}
      style={[styles.row, disabled && styles.disabled]}
    >
      <Icon name={icon} color={danger ? colors.danger : colors.hint} />
      <Label
        weight="500"
        numberOfLines={1}
        color={danger ? colors.danger : colors.text}
        style={styles.label}
      >
        {label}
      </Label>
      {note && (
        <Label size={14} color={colors.hint}>
          {note}
        </Label>
      )}
      {isSwitch && (
        <View style={[styles.track, checked && styles.trackOn]}>
          <View style={styles.thumb} />
        </View>
      )}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 20,
  },
  disabled: { opacity: 0.55 },
  label: { flex: 1 },
  track: {
    width: 38,
    height: 22,
    justifyContent: 'center',
    padding: 3,
    borderRadius: 11,
    backgroundColor: colors.hint,
  },
  trackOn: { alignItems: 'flex-end', backgroundColor: colors.blue },
  thumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
}));
