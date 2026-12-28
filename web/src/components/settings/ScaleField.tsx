import { SCALE } from '../../services/settings-storage';
import { useT } from '../../stores/settings-store';

interface Props {
  value: number;
  onChange: (value: number) => void;
}

/** Кнопки, а не ползунок: масштаб двигал бы ползунок прямо под курсором. */
export function ScaleField({ value, onChange }: Props) {
  const t = useT();
  return (
    <div className="scale" role="group" aria-label={t('Масштаб интерфейса')}>
      <span>{t('Масштаб интерфейса')}</span>
      <button
        type="button"
        aria-label={t('Уменьшить масштаб')}
        disabled={value <= SCALE.min}
        onClick={() => onChange(value - SCALE.step)}
      >
        −
      </button>
      <output>{value}%</output>
      <button
        type="button"
        aria-label={t('Увеличить масштаб')}
        disabled={value >= SCALE.max}
        onClick={() => onChange(value + SCALE.step)}
      >
        +
      </button>
    </div>
  );
}
