import { type AttachmentDraft, t } from '@chat/shared';
import { useEffect, useRef, useState } from 'react';
import { startCircle } from '../services/circle-recorder';
import type { RecordKind, Recording } from '../services/recorder';
import { startVoice } from '../services/voice-recorder';

const STARTERS = { voice: startVoice, circle: startCircle };

/** Запись голосового или кружка: seconds равно null, пока ничего не пишется. */
export function useRecorder(onDone: (draft: AttachmentDraft) => void) {
  const recording = useRef<Recording | null>(null);
  const mounted = useRef(false);
  const starting = useRef(false);
  const aborted = useRef(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const active = seconds !== null;

  // Ушли из диалога: микрофон и камеру нужно отпустить
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recording.current?.cancel();
      recording.current = null;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setSeconds(recording.current?.seconds() ?? null),
      200,
    );
    return () => clearInterval(timer);
  }, [active]);

  const start = async (kind: RecordKind) => {
    if (starting.current || recording.current) return;
    starting.current = true;
    aborted.current = false;
    setError(null);
    try {
      const started = await STARTERS[kind]();
      // Пока браузер спрашивал разрешение, могли передумать или уйти из диалога
      if (!mounted.current || aborted.current) return started.cancel();
      recording.current = started;
      setStream(started.stream ?? null);
      setSeconds(0);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      starting.current = false;
    }
  };

  const take = () => {
    const current = recording.current;
    recording.current = null;
    setSeconds(null);
    setStream(null);
    return current;
  };

  const finish = async () => {
    const current = take();
    // Записи не было: доступ не дали, и ошибка уже показана
    if (!current) return;
    const draft = await current.finish();
    if (draft) onDone(draft);
    else setError(t('Слишком короткая запись'));
  };

  return {
    seconds,
    stream,
    error,
    start,
    finish,
    /** Ждём, пока включится микрофон или камера */
    starting: () => starting.current,
    cancel: () => {
      aborted.current = true;
      take()?.cancel();
    },
  };
}
