import { Pressable, View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { Badge } from './Badge';
import { Icon, type IconName } from './icons';
import { Label } from './Label';

interface Props {
  label: string;
  active: boolean;
  /** Иконка перед надписью */
  icon?: IconName;
  unread?: { count: number; label: string };
  /** Вкладки делят ширину поровну */
  stretch?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function Tab({
  label,
  active,
  icon,
  unread,
  stretch,
  disabled,
  onPress,
}: Props) {
  const colors = useColors();
  const styles = useStyles();
  const color = active ? colors.accent : colors.hint;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.accentSoft }}
      style={[styles.tab, stretch && styles.stretch]}
    >
      {icon && <Icon name={icon} size={18} color={color} filled />}
      <Label size={15} weight="500" color={color} numberOfLines={1}>
        {label}
      </Label>
      {unread && <Badge small {...unread} />}
      {active && <View style={styles.line} />}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  tab: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  stretch: { flex: 1 },
  line: {
    position: 'absolute',
    right: 12,
    bottom: 0,
    left: 12,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: colors.accent,
  },
}));
