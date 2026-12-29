import { type StyleProp, View, type ViewStyle } from 'react-native';
import { type SeekOptions, useSeek } from '@/hooks/use-seek';
import { createStyles } from '@/theme/use-theme';

interface Props extends SeekOptions {
  label: string;
  /** Что прочитать вслух вместо голого числа */
  valueText?: string;
  style?: StyleProp<ViewStyle>;
}

export function Slider({ label, valueText, style, ...options }: Props) {
  const styles = useStyles();
  const { share, seekProps } = useSeek(options);
  const { value, range } = options;
  return (
    <View
      {...seekProps}
      accessibilityLabel={label}
      accessibilityValue={
        valueText
          ? { text: valueText }
          : { min: range.min, max: range.max, now: value }
      }
      style={[styles.touch, style]}
    >
      <View pointerEvents="none" style={styles.track}>
        <View style={[styles.played, { width: `${share * 100}%` }]} />
        <View style={[styles.thumb, { left: `${share * 100}%` }]} />
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  touch: { height: 32, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.line },
  played: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
  thumb: {
    position: 'absolute',
    top: -8,
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },
}));
