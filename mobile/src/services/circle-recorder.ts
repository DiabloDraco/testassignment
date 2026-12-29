import { type AttachmentDraft, t } from '@chat/shared';
import { Camera, type CameraView } from 'expo-camera';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { copyFiles } from '@/utils/copy-file';
import { createDraft } from './attachment-drafts';
import { MIN_SECONDS, type Recording, startClock } from './recorder';

export const CIRCLE_MAX_SECONDS = 60;
export const CIRCLE_BITS_PER_SECOND = 1_000_000;

/** false, если доступ дали только что: палец с кнопки уже убрали. */
export async function askForCamera(): Promise<boolean> {
  const before = await Promise.all([
    Camera.getCameraPermissionsAsync(),
    Camera.getMicrophonePermissionsAsync(),
  ]);
  if (before.every(({ granted }) => granted)) return true;
  const camera = await Camera.requestCameraPermissionsAsync();
  const microphone =
    camera.granted && (await Camera.requestMicrophonePermissionsAsync());
  if (!microphone || !microphone.granted) {
    throw new Error(
      t(
        'Нет доступа к камере и микрофону. Разрешите его в настройках телефона',
      ),
    );
  }
  return false;
}

const draftOf = (uri: string, duration: number) =>
  createDraft(uri, {
    kind: 'circle',
    name: `${t('Видеосообщение')}.mp4`,
    type: 'video/mp4',
    duration,
  });

/**
 * Кружок: видео с камеры. В круг его обрезает уже показ.
 * @param maxDuration сколько секунд осталось до предела
 */
export function startCircle(
  camera: CameraView,
  maxDuration = CIRCLE_MAX_SECONDS,
): Recording {
  const clock = startClock();
  const video = camera
    .recordAsync({
      maxDuration,
      // iPhone иначе запишет HEVC, а его открывают не все браузеры
      ...(Platform.OS === 'ios' && { codec: 'avc1' }),
    })
    // Камера сама останавливается на пределе
    .finally(clock.stop);
  // Ошибку покажет finish, а при отмене она никому не нужна
  video.catch(() => undefined);

  const stop = () => {
    clock.stop();
    camera.stopRecording();
    return video;
  };

  return {
    seconds: clock.seconds,
    cancel: () => {
      stop().then(
        (result) => result && draftOf(result.uri, 0).release(),
        () => undefined,
      );
    },
    finish: async () => {
      const result = await stop();
      if (!result) return null;
      const draft = draftOf(result.uri, clock.seconds());
      if (clock.seconds() >= MIN_SECONDS) return draft;
      draft.release();
      return null;
    },
  };
}

/**
 * Собирает кружок, в котором переворачивали камеру. Склеить видео телефон не
 * умеет, поэтому они лежат в одном файле подряд, а играют их по очереди.
 */
export async function joinCircles(
  drafts: AttachmentDraft[],
): Promise<AttachmentDraft | null> {
  const [first] = drafts;
  if (!first || drafts.length === 1) return first ?? null;
  const parts = drafts.map(({ file, info }) => ({
    size: file.size,
    duration: Math.round((info.duration ?? 0) * 1000) / 1000,
  }));
  const joined = new File(Paths.cache, `circle-${Date.now()}.mp4`);
  joined.create({ overwrite: true });
  await copyFiles(
    drafts.map(({ previewUrl }) => new File(previewUrl)),
    joined,
  );
  const whole = draftOf(
    joined.uri,
    parts.reduce((sum, { duration }) => sum + duration, 0),
  );
  return {
    ...whole,
    info: { ...whole.info, parts },
    // Пока кружок отправляется, показываем первое видео
    previewUrl: first.previewUrl,
    release: () => [whole, ...drafts].forEach((draft) => draft.release()),
  };
}
