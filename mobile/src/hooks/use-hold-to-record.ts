import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  type GestureResponderEvent,
  type GestureResponderHandlers,
  type ViewInstance,
} from 'react-native';
import type { useRecorder } from './use-recorder';

/** Касание короче только переключает голосовое и кружок */
const HOLD_MS = 150;
const CANCEL_DISTANCE = 100;
const LOCK_DISTANCE = 70;

interface Options {
  recorder: ReturnType<typeof useRecorder>;
  /** Кнопка переворота камеры: её нажимают вторым пальцем */
  flipButton: RefObject<ViewInstance | null>;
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
  flipButton,
  onStart,
  onTap,
  onEarly,
}: Options) {
  const [locked, setLocked] = useState(false);
  const held = useRef(false);
  const started = useRef(false);
  const origin = useRef({ x: 0, y: 0, finger: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const recording = recorder.seconds !== null;

  const letGo = () => {
    held.current = false;
    clearTimeout(timer.current);
  };

  const cancel = () => {
    letGo();
    recorder.cancel();
  };

  const lock = () => {
    if (!recording) return;
    letGo();
    setLocked(true);
  };

  const press = ({ nativeEvent }: GestureResponderEvent) => {
    held.current = true;
    origin.current = {
      x: nativeEvent.pageX,
      y: nativeEvent.pageY,
      finger: nativeEvent.identifier,
    };
    // Отпускание затерялось, и запись идёт сама: снова берём её под палец
    started.current = recording;
    if (recording) return;
    clearTimeout(timer.current);
    setLocked(false);
    timer.current = setTimeout(() => {
      started.current = true;
      onStart();
    }, HOLD_MS);
  };

  const move = ({ nativeEvent }: GestureResponderEvent) => {
    if (!held.current || !started.current) return;
    // Другим пальцем переворачивают камеру
    if (nativeEvent.identifier !== origin.current.finger) return;
    if (origin.current.x - nativeEvent.pageX > CANCEL_DISTANCE) cancel();
    else if (origin.current.y - nativeEvent.pageY > LOCK_DISTANCE) lock();
  };

  // Пока палец на кнопке записи, все касания достаются ей. Поэтому сами
  // смотрим, не попал ли второй палец по кнопке переворота
  const touch = ({ nativeEvent }: GestureResponderEvent) => {
    if (!held.current || !started.current) return;
    const finger = nativeEvent.changedTouches.find(
      ({ identifier }) => identifier !== origin.current.finger,
    );
    if (!finger) return;
    flipButton.current?.measure((_x, _y, width, height, left, top) => {
      const x = finger.pageX - left;
      const y = finger.pageY - top;
      if (x >= 0 && x <= width && y >= 0 && y <= height) recorder.flip();
    });
  };

  const release = () => {
    if (!held.current) return;
    letGo();
    if (!started.current) return onTap();
    if (!recorder.starting()) return void recorder.finish();
    recorder.cancel();
    onEarly();
  };

  // Касание забрала система, например запросом доступа к камере
  const terminate = () => {
    if (!held.current) return;
    if (recording) return lock();
    const wasStarted = started.current;
    cancel();
    if (wasStarted) onEarly();
  };

  // Свернули приложение: писать дальше Android не даст
  const leave = useEffectEvent(() => {
    if (recording) recorder.cancel();
    letGo();
  });
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') leave();
    });
    return () => {
      subscription.remove();
      clearTimeout(timer.current);
    };
  }, []);

  const handlers: GestureResponderHandlers = {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: press,
    onResponderStart: touch,
    onResponderMove: move,
    onResponderRelease: release,
    onResponderTerminate: terminate,
  };

  return { handlers, locked: locked && recording };
}
