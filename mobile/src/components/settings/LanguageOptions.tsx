import { LANGUAGES } from '@chat/shared';
import { changeSettings, useSettings } from '@/stores/settings-store';
import { Option } from '../ui/Option';

export function LanguageOptions() {
  const { language } = useSettings();
  return LANGUAGES.map(([id, name]) => (
    <Option
      key={id}
      kind="radio"
      label={name}
      checked={language === id}
      onPress={() => changeSettings({ language: id })}
    />
  ));
}
