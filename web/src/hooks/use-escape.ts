import { useEffect, useEffectEvent } from 'react';

/** Esc, который больше никому не нужен: ни окну, ни меню, ни поиску, ни записи. */
export function useEscape(onEscape: () => void): void {
  const keyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing)
      return;
    // Браузер закроет их сам, но уже после этого события
    if (document.querySelector('dialog[open], :popover-open')) return;
    // В поиске Esc сначала стирает набранное
    if (event.target instanceof HTMLInputElement && event.target.value) return;
    onEscape();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyDown(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
