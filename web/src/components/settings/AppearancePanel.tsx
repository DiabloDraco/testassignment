import type { Phrase } from '@chat/shared';
import {
  TEXT_SIZE,
  type Theme,
  type Wallpaper,
} from '../../services/settings-storage';
import {
  changeSettings,
  resetSettings,
  useSettings,
  useT,
} from '../../stores/settings-store';
import { Panel } from './Panel';
import { RangeField } from './RangeField';
import { ScaleField } from './ScaleField';

const THEMES: [Theme, Phrase][] = [
  ['system', 'Как в системе'],
  ['light', 'Светлая'],
  ['dark', 'Тёмная'],
];

const WALLPAPERS: [Wallpaper, Phrase][] = [
  ['green', 'Зелёный'],
  ['blue', 'Голубой'],
  ['sunset', 'Закат'],
  ['violet', 'Сиреневый'],
  ['plain', 'Без узора'],
];

export function AppearancePanel({ onBack }: { onBack?: () => void }) {
  const t = useT();
  const settings = useSettings();

  return (
    <Panel title={t('Оформление')} onBack={onBack}>
      <div className="panel-group">
        <h3>{t('Размер')}</h3>
        <RangeField
          label={t('Текст сообщений')}
          unit=" px"
          range={TEXT_SIZE}
          value={settings.textSize}
          onChange={(textSize) => changeSettings({ textSize })}
        />
        <div className="preview" aria-hidden="true">
          <p className="bubble theirs first last">
            {t('Так будет выглядеть текст')}
          </p>
          <p className="bubble mine first last">
            {t('Отлично, читается легко')}
          </p>
        </div>
        <ScaleField
          value={settings.scale}
          onChange={(scale) => changeSettings({ scale })}
        />
      </div>

      <fieldset className="panel-group">
        <legend>{t('Тема')}</legend>
        {THEMES.map(([theme, label]) => (
          <label key={theme} className="option">
            <input
              type="radio"
              name="theme"
              checked={settings.theme === theme}
              onChange={() => changeSettings({ theme })}
            />
            {t(label)}
          </label>
        ))}
      </fieldset>

      <fieldset className="panel-group">
        <legend>{t('Фон переписки')}</legend>
        <div className="wallpapers">
          {WALLPAPERS.map(([wallpaper, label]) => (
            <label key={wallpaper} data-wallpaper={wallpaper} title={t(label)}>
              <input
                type="radio"
                name="wallpaper"
                aria-label={t(label)}
                checked={settings.wallpaper === wallpaper}
                onChange={() => changeSettings({ wallpaper })}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="panel-group">
        <h3>{t('Клавиатура')}</h3>
        <label className="option">
          <input
            type="checkbox"
            checked={settings.sendByEnter}
            onChange={(event) =>
              changeSettings({ sendByEnter: event.target.checked })
            }
          />
          {t('Отправлять по Enter')}
        </label>
        <p className="panel-hint">
          {settings.sendByEnter
            ? t('Новая строка: Shift+Enter')
            : t('Отправка: Ctrl+Enter или ⌘+Enter')}
        </p>
      </div>

      <button type="button" className="text-button" onClick={resetSettings}>
        {t('Вернуть как было')}
      </button>
      <p className="panel-hint centered">
        {t('Оформление сохраняется только в этом браузере')}
      </p>
    </Panel>
  );
}
