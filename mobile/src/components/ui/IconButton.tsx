import {
  type GestureResponderEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Icon, type IconName } from './icons';

interface Props {
  icon: IconName;
  label: string;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: (event: GestureResponderEvent) => void;
}

export function IconButton({
  icon,
  label,
  color,
  disabled,
  style,
  onPress,
}: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      android_ripple={{ color: colors.line, borderless: true, radius: 22 }}
      style={[styles.button, style]}
    >
      <Icon name={icon} color={color ?? colors.hint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
