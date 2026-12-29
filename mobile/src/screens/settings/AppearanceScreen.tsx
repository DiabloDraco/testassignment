import type { Phrase } from '@chat/shared';
import { StyleSheet, View } from 'react-native';
import { BubblePreview } from '@/components/settings/BubblePreview';
import { Group, Hint, Panel } from '@/components/settings/Panel';
import { WallpaperPicker } from '@/components/settings/WallpaperPicker';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { Option } from '@/components/ui/Option';
import { Slider } from '@/components/ui/Slider';
import { TEXT_SIZE, type Theme } from '@/services/settings-storage';
import {
  changeSettings,
  resetSettings,
  useSettings,
  useT,
} from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

const THEMES: [Theme, Phrase][] = [
  ['system', 'Как в системе'],
  ['light', 'Светлая'],
  ['dark', 'Тёмная'],
];

export function AppearanceScreen() {
  const t = useT();
  const colors = useColors();
  const { textSize, theme } = useSettings();

  return (
    <Panel title={t('Оформление')}>
      <Group title={t('Размер')} inset>
        <View style={styles.size}>
          <Label>{t('Текст сообщений')}</Label>
          <Label color={colors.hint}>{textSize}</Label>
        </View>
        <Slider
          label={t('Текст сообщений')}
          range={TEXT_SIZE}
          value={textSize}
          onChange={(next) => changeSettings({ textSize: next })}
        />
        <BubblePreview />
      </Group>
      <Group title={t('Тема')} inset>
        {THEMES.map(([name, label]) => (
          <Option
            key={name}
            kind="radio"
            label={t(label)}
            checked={theme === name}
            onPress={() => changeSettings({ theme: name })}
          />
        ))}
      </Group>
      <Group title={t('Фон переписки')} inset>
        <WallpaperPicker />
      </Group>
      <Button
        title={t('Вернуть как было')}
        style={{ marginTop: 12 }}
        onPress={resetSettings}
      />
      <Hint center>{t('Оформление сохраняется только на этом телефоне')}</Hint>
    </Panel>
  );
}

const styles = StyleSheet.create({
  size: { flexDirection: 'row', justifyContent: 'space-between' },
});
