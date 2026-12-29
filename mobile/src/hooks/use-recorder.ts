import { type AttachmentDraft, t } from '@chat/shared';
import type { CameraView } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { askForCamera, startCircle } from '@/services/circle-recorder';
import { silence } from '@/services/playback';
import type { RecordKind, Recording } from '@/services/recorder';
import { askForMicrophone, startVoice } from '@/services/voice-recorder';

const TICK_MS = 200;

/** Запись голосового или кружка: seconds равно null, пока ничего не пишется. */
export function useRecorder(
  onDone: (draft: AttachmentDraft) => void,
  /** Доступ только что дали: кнопку нужно зажать ещё раз */
  onAllowed: () => void,
) {
  const recording = useRef<Recording | null>(null);
  const mounted = useRef(false);
  const starting = useRef(false);
  const aborted = useRef(false);
  const onCamera = useRef<((camera: CameraView | null) => void) | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = seconds !== null;

  // Ушли из диалога: микрофон и камеру нужно отпустить
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recording.current?.cancel();
      recording.current = null;
      onCamera.current?.(null);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setSeconds(recording.current?.seconds() ?? null),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [active]);

  /** Показывает камеру и ждёт, пока она включится. null, если передумали. */
  const openCamera = async () => {
    const ready = new Promise<CameraView | null>((resolve) => {
      onCamera.current = resolve;
    });
    setCameraOpen(true);
    return ready;
  };

  const begin = async (kind: RecordKind): Promise<Recording | null> => {
    const allowed = await (kind === 'voice'
      ? askForMicrophone()
      : askForCamera());
    if (!mounted.current || aborted.current) return null;
    if (!allowed) {
      onAllowed();
      return null;
    }
    setPreparing(true);
    if (kind === 'voice') return startVoice();
    const camera = await openCamera();
    return camera && startCircle(camera);
  };

  const start = async (kind: RecordKind) => {
    if (starting.current || recording.current) return;
    starting.current = true;
    aborted.current = false;
    setError(null);
    silence();
    try {
      const started = await begin(kind);
      // Пока телефон спрашивал разрешение, могли передумать или уйти из диалога
      if (!mounted.current || aborted.current) {
        started?.cancel();
        setCameraOpen(false);
        return;
      }
      if (!started) return;
      recording.current = started;
      setSeconds(0);
    } catch (reason) {
      setCameraOpen(false);
      // Запись отменили сами: ошибка уже не важна
      if (!aborted.current) setError((reason as Error).message);
    } finally {
      starting.current = false;
      setPreparing(false);
      onCamera.current = null;
    }
  };

  const take = () => {
    const current = recording.current;
    recording.current = null;
    setSeconds(null);
    return current;
  };

  return {
    seconds,
    /** Микрофон или камера включаются: кнопка уже отвечает на палец */
    preparing,
    /** Камеру надо показать: кружок пишет то, что она видит */
    cameraOpen,
    /** Камера включилась или, если null, не смогла */
    cameraReady: (camera: CameraView | null) => {
      if (!camera) setError(t('Не нашли камеру или микрофон'));
      if (!camera) setCameraOpen(false);
      onCamera.current?.(camera);
    },
    error,
    start,
    finish: async () => {
      const current = take();
      // Записи не было: доступ не дали, и ошибка уже показана
      if (!current) return;
      try {
        // Камеру убираем после: без неё файл не допишется
        const draft = await current.finish();
        if (draft) onDone(draft);
        else setError(t('Слишком короткая запись'));
      } catch {
        setError(t('Что-то пошло не так'));
      } finally {
        setCameraOpen(false);
      }
    },
    /** Ждём, пока включится микрофон или камера */
    starting: () => starting.current,
    cancel: () => {
      aborted.current = true;
      setPreparing(false);
      take()?.cancel();
      onCamera.current?.(null);
      setCameraOpen(false);
    },
  };
}
