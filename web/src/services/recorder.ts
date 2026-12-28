import type { AttachmentDraft } from '@chat/shared';

const MIN_SECONDS = 0.5;

export type RecordKind = 'voice' | 'circle';

/** Запись, которой управляет человек: голосовое или кружок. */
export interface Recording {
  seconds: () => number;
  /** null, если запись вышла слишком короткой */
  finish: () => Promise<AttachmentDraft | null>;
  cancel: () => void;
  /** Картинка с камеры, если пишем видео */
  stream?: MediaStream;
}

interface Options {
  /** Подойдёт первый формат, который умеет браузер */
  formats: string[];
  maxSeconds?: number;
  videoBitsPerSecond?: number;
  onRelease?: () => void;
}

/** Пишет поток в файл и отпускает микрофон с камерой, когда закончит. */
export function record(
  stream: MediaStream,
  { formats, maxSeconds, videoBitsPerSecond, onRelease }: Options,
) {
  const recorder = new MediaRecorder(stream, {
    mimeType: formats.find((format) => MediaRecorder.isTypeSupported(format)),
    videoBitsPerSecond,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => chunks.push(event.data);

  const startedAt = performance.now();
  let duration: number | null = null;
  const seconds = () => duration ?? (performance.now() - startedAt) / 1000;
  const stop = () => {
    if (recorder.state !== 'inactive') recorder.stop();
    duration ??= seconds();
  };
  const limit = maxSeconds && setTimeout(stop, maxSeconds * 1000);

  const stopped = new Promise((resolve) => {
    recorder.onstop = resolve;
  }).then(() => {
    clearTimeout(limit);
    // Устройство могли отключить: тогда запись остановилась сама
    duration ??= seconds();
    // Без этого браузер продолжит показывать, что микрофон включён
    stream.getTracks().forEach((track) => track.stop());
    onRelease?.();
  });
  recorder.start();

  return {
    seconds,
    cancel: stop,
    finish: async () => {
      stop();
      await stopped;
      const length = seconds();
      if (length < MIN_SECONDS) return null;
      const type = recorder.mimeType;
      return { file: new Blob(chunks, { type }), type, duration: length };
    },
  };
}

interface DeviceErrors {
  unsupported: string;
  missing: string;
  denied: string;
}

export async function openDevice(
  constraints: MediaStreamConstraints,
  errors: DeviceErrors,
): Promise<MediaStream> {
  // На http-страницах, кроме localhost, браузер не даёт устройства вовсе
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    throw new Error(errors.unsupported);
  }
  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    throw new Error(
      (error as Error).name === 'NotFoundError'
        ? errors.missing
        : errors.denied,
      { cause: error },
    );
  }
}
