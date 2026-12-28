import { useT } from '../../stores/settings-store';

export function Ticks({ read }: { read: boolean }) {
  const t = useT();
  return (
    <svg
      className="ticks"
      viewBox="0 0 18 12"
      role="img"
      aria-label={read ? t('Прочитано') : t('Доставлено')}
    >
      <path d="M1 6.5l3.5 3.5L11 2.5" />
      {read && <path d="M8.5 9l1 1L16 2.5" />}
    </svg>
  );
}
