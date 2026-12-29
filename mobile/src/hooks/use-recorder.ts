import { type AttachmentDraft, t } from '@chat/shared';
import type { CameraType, CameraView } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import {
  askForCamera,
  CIRCLE_MAX_SECONDS,
  joinCircles,
  startCircle,
} from '@/services/circle-recorder';
import { silence } from '@/services/playback';
import {
  MIN_SECONDS,
  type RecordKind,
  type Recording,
} from '@/services/recorder';
import { askForMicrophone, startVoice } from '@/services/voice-recorder';
import { errorText } from '@/utils/error-text';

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
  // Камеру перевернули: файл на этом кончается, и дальше пишется новый.
  // Готовые ждут здесь, а в конце все уходят одним кружком
  const parts = useRef<AttachmentDraft[]>([]);
  const flipping = useRef<Promise<void> | null>(null);
  const stopping = useRef(false);
  const [facing, setFacing] = useState<CameraType>('front');
  const [seconds, setSeconds] = useState<number | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = seconds !== null;

  const recorded = () =>
    parts.current.reduce((sum, { info }) => sum + (info.duration ?? 0), 0);

  const dropParts = () =>
    parts.current.splice(0).forEach((draft) => draft.release());

  // Ушли из диалога: микрофон и камеру нужно отпустить
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recording.current?.cancel();
      recording.current = null;
      onCamera.current?.(null);
      dropParts();
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      // Пока камера переворачивается, записи нет, а время стоит
      () =>
        setSeconds((last) =>
          last === null || !recording.current
            ? last
            : recorded() + recording.current.seconds(),
        ),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [active]);

  /** Ждёт, пока камера включится. null, если передумали. */
  const waitForCamera = (show: () => void) =>
    new Promise<CameraView | null>((resolve) => {
      onCamera.current = resolve;
      show();
    });

  const turnCamera = async (current: Recording) => {
    try {
      // Перевернули раньше, чем камера начала снимать: терять тут нечего
      const draft = await current.finish().catch(() => null);
      if (draft) parts.current.push(draft);
      if (!mounted.current || aborted.current) return dropParts();
      if (stopping.current) return;
      const camera = await waitForCamera(() =>
        setFacing((last) => (last === 'front' ? 'back' : 'front')),
      );
      if (!camera || !mounted.current || aborted.current || stopping.current)
        return;
      recording.current = startCircle(camera, CIRCLE_MAX_SECONDS - recorded());
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      onCamera.current = null;
      flipping.current = null;
    }
  };

  const flip = () => {
    const current = recording.current;
    if (!current || !cameraOpen || flipping.current) return;
    // До предела почти ничего не осталось: второе видео уже не поместится
    if (recorded() + current.seconds() > CIRCLE_MAX_SECONDS - MIN_SECONDS)
      return;
    recording.current = null;
    flipping.current = turnCamera(current);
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
    const camera = await waitForCamera(() => setCameraOpen(true));
    return camera && startCircle(camera);
  };

  const start = async (kind: RecordKind) => {
    if (starting.current || recording.current || flipping.current) return;
    starting.current = true;
    aborted.current = false;
    stopping.current = false;
    setError(null);
    setFacing('front');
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
      if (!aborted.current) setError(errorText(reason));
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
    facing,
    flip,
    finish: async () => {
      stopping.current = true;
      onCamera.current?.(null);
      const turned = flipping.current;
      const current = take();
      // Записи не было: доступ не дали, и ошибка уже показана
      if (!current && !turned && !parts.current.length) return;
      try {
        await turned;
        // Камеру убираем после: без неё файл не допишется
        const last = await current?.finish().catch((reason: unknown) => {
          // Отпустили сразу после переворота: вторая камера ничего не успела
          // снять, но то, что было до неё, терять нельзя
          if (!parts.current.length) throw reason;
          return null;
        });
        if (last) parts.current.push(last);
        const draft = await joinCircles(parts.current);
        // Теперь файлами распоряжается отправка
        parts.current = [];
        if (draft) onDone(draft);
        else setError(t('Слишком короткая запись'));
      } catch {
        dropParts();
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
      dropParts();
      onCamera.current?.(null);
      setCameraOpen(false);
    },
  };
}
