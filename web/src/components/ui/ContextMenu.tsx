import {
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from 'react';
import { useSettings } from '../../stores/settings-store';

export interface MenuItem {
  label: string;
  icon: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

interface Props {
  /** Точка нажатия в координатах окна */
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}

const MARGIN = 8;

/** Меню у курсора. Popover сам закрывается по Esc и нажатию мимо. */
export function ContextMenu({ x, y, items, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const scale = useSettings().scale / 100;

  useLayoutEffect(() => {
    const element = menu.current!;
    element.showPopover();
    // У края окна сдвигаем, чтобы меню было видно целиком
    const { width, height } = element.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - width - MARGIN);
    const top = Math.min(y, window.innerHeight - height - MARGIN);
    element.style.left = `${Math.max(MARGIN, left) / scale}px`;
    element.style.top = `${Math.max(MARGIN, top) / scale}px`;
    element.querySelector('button')?.focus();
  }, [x, y, scale]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = [...menu.current!.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons.at((index + step) % buttons.length)?.focus();
  };

  return (
    <div
      ref={menu}
      popover="auto"
      role="menu"
      className="context-menu"
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      onToggle={(event) => event.newState === 'closed' && onClose()}
    >
      {items.map(({ label, icon, danger, onSelect }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          className={danger ? 'danger' : undefined}
          onClick={() => {
            onSelect();
            onClose();
          }}
        >
          {icon}
          {label}
        </button>
      ))}
    </div>
  );
}
