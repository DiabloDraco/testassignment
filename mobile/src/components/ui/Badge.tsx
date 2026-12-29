import { StyleSheet, View } from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Label } from './Label';

interface Props {
  count: number;
  label: string;
  small?: boolean;
}

export function Badge({ count, label, small }: Props) {
  const colors = useColors();
  if (count === 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.badge,
        small && styles.small,
        { backgroundColor: colors.blue },
      ]}
    >
      <Label
        size={small ? 12 : 14}
        weight="500"
        color={colors.onBlue}
        maxFontSizeMultiplier={1}
      >
        {count > 99 ? '99+' : count}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
    borderRadius: 12,
  },
  small: { minWidth: 20, height: 20, paddingHorizontal: 6 },
});
