import type { CSSProperties } from 'react';
import { useT } from '../../stores/settings-store';
import { CloseIcon } from '../ui/icons';

interface Props {
  /** От 0 до 1 */
  progress: number;
  onCancel: () => void;
}

/** Кольцо загрузки. Нажатие отменяет отправку. */
export function UploadButton({ progress, onCancel }: Props) {
  const t = useT();
  return (
    <button
      type="button"
      className="round upload"
      style={{ '--progress': `${progress * 100}%` } as CSSProperties}
      aria-label={t('Отменить отправку, загружено {percent}%', {
        percent: Math.round(progress * 100),
      })}
      // Файл уже на сервере, сообщение вот-вот уйдёт: отменять поздно
      disabled={progress >= 1}
      onClick={onCancel}
    >
      <CloseIcon />
    </button>
  );
}
