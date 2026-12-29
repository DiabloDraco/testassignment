import { LanguageOptions } from '@/components/settings/LanguageOptions';
import { Group, Panel } from '@/components/settings/Panel';
import { useT } from '@/stores/settings-store';

export function LanguageScreen() {
  const t = useT();
  return (
    <Panel title={t('Язык')}>
      <Group inset>
        <LanguageOptions />
      </Group>
    </Panel>
  );
}
