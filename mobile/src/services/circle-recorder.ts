import { t } from '@chat/shared';
import { Camera, type CameraView } from 'expo-camera';
import { Platform } from 'react-native';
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

/** Кружок: видео с передней камеры. В круг его обрезает уже показ. */
export function startCircle(camera: CameraView): Recording {
  const clock = startClock();
  const video = camera
    .recordAsync({
      maxDuration: CIRCLE_MAX_SECONDS,
      // iPhone иначе запишет HEVC, а его открывают не все браузеры
      ...(Platform.OS === 'ios' && { codec: 'avc1' }),
    })
    // Камера сама останавливается на пределе
    .finally(clock.stop);
  // Ошибку покажет finish, а при отмене она никому не нужна
  video.catch(() => undefined);

  const draftOf = (uri: string) =>
    createDraft(uri, {
      kind: 'circle',
      name: `${t('Видеосообщение')}.mp4`,
      type: 'video/mp4',
      duration: clock.seconds(),
    });

  const stop = () => {
    clock.stop();
    camera.stopRecording();
    return video;
  };

  return {
    seconds: clock.seconds,
    cancel: () => {
      stop().then(
        (result) => result && draftOf(result.uri).release(),
        () => undefined,
      );
    },
    finish: async () => {
      const result = await stop();
      if (!result) return null;
      const draft = draftOf(result.uri);
      if (clock.seconds() >= MIN_SECONDS) return draft;
      draft.release();
      return null;
    },
  };
}
