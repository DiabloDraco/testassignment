import { formatDuration } from '@chat/shared';
import { useT } from '../../stores/settings-store';
import { TrashIcon } from '../ui/icons';

interface Props {
  seconds: number;
  /** Кружок больше не пишется: дошёл до предела */
  full: boolean;
  /** Запись закреплена, кнопку можно не держать */
  locked: boolean;
  onCancel: () => void;
}

/** Встаёт на место поля ввода, пока идёт запись. */
export function RecordingStatus({ seconds, full, locked, onCancel }: Props) {
  const t = useT();
  return (
    <div className="composer-box recording">
      {locked && (
        <button
          type="button"
          className="icon-button"
          aria-label={t('Удалить запись')}
          title={t('Удалить запись')}
          onClick={onCancel}
        >
          <TrashIcon />
        </button>
      )}
      {!full && <span className="recording-dot" />}
      <span role="timer">{formatDuration(seconds)}</span>
      <span className="recording-hint">
        {locked
          ? full
            ? t('Готово, можно отправлять')
            : t('Идёт запись')
          : full
            ? t('Готово, отпустите кнопку')
            : t('Влево: отмена')}
      </span>
    </div>
  );
}
