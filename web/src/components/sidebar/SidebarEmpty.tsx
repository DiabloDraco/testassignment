import type { ReactNode } from 'react';

interface Props {
  icon: ReactNode;
  title: string;
  text: string;
}

/** Пустое состояние боковой панели. */
export function SidebarEmpty({ icon, title, text }: Props) {
  return (
    <div className="sidebar-empty">
      <span className="sidebar-empty-icon">{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
