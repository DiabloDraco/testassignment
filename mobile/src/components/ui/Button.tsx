import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Label } from './Label';

interface Props {
  title: string;
  /** primary закрашена и главная на экране, text стоит рядом с ней */
  kind?: 'primary' | 'text';
  danger?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
}

export function Button({
  title,
  kind = 'text',
  danger,
  disabled,
  style,
  onPress,
}: Props) {
  const colors = useColors();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: primary ? '#ffffff33' : colors.accentSoft }}
      style={[
        styles.button,
        primary && [styles.primary, { backgroundColor: colors.blue }],
        disabled && styles.disabled,
        style,
      ]}
    >
      <Label
        center
        weight="600"
        color={primary ? colors.onBlue : danger ? colors.danger : colors.accent}
      >
        {title}
      </Label>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 10,
    overflow: 'hidden',
  },
  primary: { minHeight: 54 },
  disabled: { opacity: 0.55 },
});
