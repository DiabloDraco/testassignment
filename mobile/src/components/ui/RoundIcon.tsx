import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Icon, type IconName } from './icons';

interface Props {
  icon: IconName;
  /** Полупрозрачный фон: значок лежит поверх фото или видео */
  shaded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Круглый значок у голосовых, файлов и видео. */
export function RoundIcon({ icon, shaded, style }: Props) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.round,
        { backgroundColor: shaded ? '#00000073' : colors.blue },
        style,
      ]}
    >
      <Icon
        name={icon}
        color={colors.onBlue}
        filled={icon === 'play'}
        strokeWidth={icon === 'pause' ? 4 : 1.8}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
  },
});
