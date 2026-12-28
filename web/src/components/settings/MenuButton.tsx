import type { ReactNode } from 'react';

interface Props {
  icon: ReactNode;
  label: string;
  note?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function MenuButton({
  icon,
  label,
  note,
  danger,
  disabled,
  onClick,
}: Props) {
  return (
    <button
      type="button"
      className={danger ? 'menu-button danger' : 'menu-button'}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
      {note && <small>{note}</small>}
    </button>
  );
}
