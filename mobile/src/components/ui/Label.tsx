import {
  type StyleProp,
  Text,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useColors } from '@/theme/use-theme';

/** Семейство собрано из файлов шрифта в app.json и понимает fontWeight */
export const FONT = 'Onest';

/** Крупный шрифт в настройках телефона учитываем, но в меру: ряды не резиновые */
export const MAX_FONT_SCALE = 1.4;

interface Props extends TextProps {
  size?: number;
  weight?: '400' | '500' | '600' | '700';
  color?: string;
  center?: boolean;
  style?: StyleProp<TextStyle>;
}

/** Любая надпись: шрифт приложения и цвет темы. */
export function Label({
  size = 16,
  weight = '400',
  color,
  center,
  style,
  ...text
}: Props) {
  const colors = useColors();
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...text}
      style={[
        {
          fontFamily: FONT,
          fontSize: size,
          fontWeight: weight,
          color: color ?? colors.text,
          includeFontPadding: false,
        },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
