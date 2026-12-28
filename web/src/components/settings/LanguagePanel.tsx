import { LANGUAGES } from '@chat/shared';
import { changeSettings, useSettings, useT } from '../../stores/settings-store';
import { Panel } from './Panel';

export function LanguagePanel({ onBack }: { onBack?: () => void }) {
  const t = useT();
  const { language } = useSettings();

  return (
    <Panel title={t('Язык')} onBack={onBack}>
      <div className="panel-group" role="radiogroup" aria-label={t('Язык')}>
        {LANGUAGES.map(([id, name]) => (
          <label key={id} className="option" lang={id}>
            <input
              type="radio"
              name="language"
              checked={language === id}
              onChange={() => changeSettings({ language: id })}
            />
            {name}
          </label>
        ))}
      </div>
    </Panel>
  );
}
