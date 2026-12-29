import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { Wallpaper as WallpaperName } from '@/services/settings-storage';
import { GRADIENT_STOPS, gradientOf, hasPattern } from '@/theme/wallpapers';
import { circle, rect } from '@/utils/svg-path';

const TILE = 240;

/** Весь рисунок одним контуром: сердечко, звезда, чашка и прочее */
const PATTERN = [
  'M24 30h34a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H42l-12 9v-9h-6a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8z',
  'M128 48c-10-8-18-14-18-23a9.5 9.5 0 0 1 18-4 9.5 9.5 0 0 1 18 4c0 9-8 15-18 23z',
  'M204 22l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',
  circle(52, 122, 19),
  'M44 126c4 6 12 6 16 0M46 116v2M58 116v2',
  'M112 100h40v30a12 12 0 0 1-12 12h-16a12 12 0 0 1-12-12zM152 108h6a8 8 0 0 1 0 16h-6M124 82v8M138 82v8',
  'M196 96v34M196 96l24-6v32',
  circle(190, 131, 6),
  circle(214, 123, 6),
  rect(22, 180, 46, 32, 7),
  circle(45, 196, 9),
  'M34 180l5-7h12l5 7',
  'M138 172a22 22 0 1 0 12 36 18 18 0 0 1-12-36z',
  'M182 186h40v28h-40zM182 186l20 16 20-16',
].join('');

interface Props {
  name: WallpaperName;
  dark: boolean;
}

/** Фон переписки. Размером с окно: клавиатура его не сдвигает. */
export const Wallpaper = memo(function Wallpaper({ name, dark }: Props) {
  const { width, height } = useWindowDimensions();
  // Меню навигации и строка состояния в размер окна могут не входить
  const size = { width, height: height + 100 };
  const tiles = [];
  for (let y = 0; y < size.height; y += TILE)
    for (let x = 0; x < size.width; x += TILE) tiles.push({ x, y });

  return (
    <View style={styles.fill} pointerEvents="none">
      <LinearGradient
        colors={gradientOf(name, dark)}
        locations={GRADIENT_STOPS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={size}
      >
        {hasPattern(name) && (
          <Svg {...size}>
            <G
              fill="none"
              stroke={dark ? '#ffffff' : '#123a24'}
              strokeOpacity={dark ? 0.05 : 0.13}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {tiles.map(({ x, y }) => (
                <G key={`${x}:${y}`} transform={`translate(${x} ${y})`}>
                  <Path d={PATTERN} />
                </G>
              ))}
            </G>
          </Svg>
        )}
      </LinearGradient>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
