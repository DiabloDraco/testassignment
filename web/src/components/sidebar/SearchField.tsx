import { useT } from '../../stores/settings-store';
import { SearchIcon } from '../ui/icons';

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Встать в поле, когда откроется окно */
  autoFocus?: boolean;
}

export function SearchField({ value, onChange, autoFocus }: Props) {
  const t = useT();
  return (
    <label className="search">
      <SearchIcon />
      <input
        type="search"
        data-autofocus={autoFocus}
        placeholder={t('Найти человека')}
        aria-label={t('Найти человека по имени или логину')}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
