import { t } from '@chat/shared';
import { createDraft } from './attachment-drafts';
import { openDevice, record, type Recording } from './recorder';

export const CIRCLE_MAX_SECONDS = 60;

// mp4 первым: его проигрывают все браузеры, включая старые Safari
const FORMATS = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
];
const BITS_PER_SECOND = 1_000_000;

/** Кружок: видео с передней камеры. В круг его обрезает уже показ. */
export async function startCircle(): Promise<Recording> {
  const stream = await openDevice(
    {
      audio: true,
      video: {
        facingMode: 'user',
        width: { ideal: 480 },
        height: { ideal: 480 },
      },
    },
    {
      unsupported: t('Запись видео работает только по https или на localhost'),
      missing: t('Не нашли камеру или микрофон'),
      denied: t(
        'Нет доступа к камере и микрофону. Разрешите его в настройках браузера',
      ),
    },
  );
  const { seconds, cancel, finish } = record(stream, {
    formats: FORMATS,
    maxSeconds: CIRCLE_MAX_SECONDS,
    videoBitsPerSecond: BITS_PER_SECOND,
  });

  return {
    stream,
    seconds,
    cancel,
    finish: async () => {
      const result = await finish();
      if (!result) return null;
      const { file, type, duration } = result;
      const extension = type.startsWith('video/mp4') ? 'mp4' : 'webm';
      return createDraft(file, {
        kind: 'circle',
        name: `${t('Видеосообщение')}.${extension}`,
        type,
        duration,
      });
    },
  };
}
