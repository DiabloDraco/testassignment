import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { useRecorder } from './use-recorder';

const HOLD_MS = 250;
const CANCEL_PX = 100;
const LOCK_PX = 70;

interface Options {
  recorder: ReturnType<typeof useRecorder>;
  onStart: () => void;
  /** Нажали и сразу отпустили */
  onTap: () => void;
  /** Отпустили раньше, чем включилась камера или микрофон */
  onEarly: () => void;
}

/**
 * Кнопка записи: удержание пишет, отпускание отправляет, движение влево
 * отменяет, а вверх закрепляет запись, чтобы не держать кнопку.
 */
export function useHoldToRecord({
  recorder,
  onStart,
  onTap,
  onEarly,
}: Options) {
  const [held, setHeld] = useState(false);
  const [locked, setLocked] = useState(false);
  const origin = useRef({ x: 0, y: 0 });
  const started = useRef(false);
  const recording = recorder.seconds !== null;

  const press = (x: number, y: number) => {
    if (held || recording) return;
    origin.current = { x, y };
    started.current = false;
    setLocked(false);
    setHeld(true);
  };

  const begin = useEffectEvent(() => {
    started.current = true;
    onStart();
  });

  const cancel = useEffectEvent(() => {
    setHeld(false);
    recorder.cancel();
  });

  const lock = useEffectEvent(() => {
    if (!recording) return;
    setHeld(false);
    setLocked(true);
  });

  const release = useEffectEvent(() => {
    setHeld(false);
    if (!started.current) return onTap();
    if (!recorder.starting()) return void recorder.finish();
    recorder.cancel();
    onEarly();
  });

  const move = useEffectEvent((event: PointerEvent) => {
    if (!started.current) return;
    // Отпускание съел запрос доступа к камере: кнопку уже никто не держит
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      cancel();
      onEarly();
      return;
    }
    if (origin.current.x - event.clientX > CANCEL_PX) cancel();
    else if (origin.current.y - event.clientY > LOCK_PX) lock();
  });

  // Ушли в другое окно: отпускание сюда уже не придёт
  const leave = useEffectEvent(() => {
    if (recording) lock();
    else cancel();
  });

  const keyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    cancel();
  });

  const keyUp = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter') release();
  });

  // Слушаем всё окно: палец или курсор за время записи уходит с кнопки
  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => begin(), HOLD_MS);
    const abort = new AbortController();
    const { signal } = abort;
    window.addEventListener('pointermove', (event) => move(event), { signal });
    window.addEventListener('pointerup', () => release(), { signal });
    window.addEventListener('pointercancel', () => cancel(), { signal });
    window.addEventListener('blur', () => leave(), { signal });
    window.addEventListener('keyup', (event) => keyUp(event), { signal });
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [held]);

  const busy = held || (locked && recording);
  useEffect(() => {
    if (!busy) return;
    const listener = (event: KeyboardEvent) => keyDown(event);
    // Раньше остальных: иначе тот же Esc закроет и диалог
    window.addEventListener('keydown', listener, { capture: true });
    return () =>
      window.removeEventListener('keydown', listener, { capture: true });
  }, [busy]);

  return { press, locked: locked && recording };
}
