import type { ReactNode } from 'react';
import { useT } from '../../stores/settings-store';
import { BackIcon } from '../ui/icons';

interface Props {
  title: string;
  /** Нет у первого экрана: из него выходят, закрывая окно */
  onBack?: () => void;
  children: ReactNode;
}

/** Один экран в окне настроек. Esc возвращает на шаг назад. */
export function Panel({ title, onBack, children }: Props) {
  const t = useT();
  return (
    <section
      className="panel"
      aria-label={title}
      // Нажатие на пустое место оставляет фокус здесь, и Esc продолжает работать
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !onBack) return;
        // Иначе браузер закроет всё окно
        event.preventDefault();
        onBack();
      }}
    >
      <header className="panel-head">
        {onBack && (
          <button
            className="icon-button"
            aria-label={t('Назад')}
            autoFocus
            onClick={onBack}
          >
            <BackIcon />
          </button>
        )}
        <h2>{title}</h2>
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}
