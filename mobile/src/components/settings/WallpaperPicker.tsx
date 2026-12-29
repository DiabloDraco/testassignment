import type { Phrase } from '@chat/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Wallpaper } from '@/services/settings-storage';
import {
  changeSettings,
  useDarkTheme,
  useSettings,
  useT,
} from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { GRADIENT_STOPS, gradientOf } from '@/theme/wallpapers';

const WALLPAPERS: [Wallpaper, Phrase][] = [
  ['green', 'Зелёный'],
  ['blue', 'Голубой'],
  ['sunset', 'Закат'],
  ['violet', 'Сиреневый'],
  ['plain', 'Без узора'],
];

export function WallpaperPicker() {
  const t = useT();
  const colors = useColors();
  const dark = useDarkTheme();
  const { wallpaper } = useSettings();
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {WALLPAPERS.map(([name, label]) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityLabel={t(label)}
          accessibilityState={{ checked: wallpaper === name }}
          onPress={() => changeSettings({ wallpaper: name })}
          style={[
            styles.item,
            { borderColor: wallpaper === name ? colors.accent : 'transparent' },
          ]}
        >
          <LinearGradient
            colors={gradientOf(name, dark)}
            locations={GRADIENT_STOPS}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.sample, { borderColor: colors.line }]}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', gap: 6, paddingVertical: 6 },
  item: {
    flex: 1,
    height: 88,
    padding: 3,
    borderWidth: 2,
    borderRadius: 14,
  },
  sample: { flex: 1, borderWidth: 1, borderRadius: 9 },
});
