import { StyleSheet, View } from 'react-native';
import { useDarkTheme, useSettings, useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Wallpaper } from '../thread/Wallpaper';
import { Label } from '../ui/Label';

/** Как выглядят сообщения с выбранными фоном и размером текста. */
export function BubblePreview() {
  const t = useT();
  const colors = useColors();
  const dark = useDarkTheme();
  const { textSize, wallpaper } = useSettings();
  return (
    <View
      style={styles.preview}
      importantForAccessibility="no-hide-descendants"
    >
      <Wallpaper name={wallpaper} dark={dark} />
      <Label
        size={textSize}
        style={[styles.bubble, { backgroundColor: colors.theirs }]}
      >
        {t('Так будет выглядеть текст')}
      </Label>
      <Label
        size={textSize}
        style={[styles.bubble, styles.mine, { backgroundColor: colors.mine }]}
      >
        {t('Отлично, читается легко')}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    gap: 6,
    marginVertical: 8,
    padding: 14,
    borderRadius: 14,
    overflow: 'hidden',
  },
  bubble: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    overflow: 'hidden',
  },
  mine: { alignSelf: 'flex-end' },
});
