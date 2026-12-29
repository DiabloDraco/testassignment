import { t } from '@chat/shared';
import {
  AudioModule,
  type RecordingOptions,
  RecordingPresets,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { createDraft } from './attachment-drafts';
import { MIN_SECONDS, type Recording, startClock } from './recorder';

const OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64_000,
  isMeteringEnabled: true,
};
const SAMPLE_MS = 50;
const BARS = 48;

/** false, если доступ дали только что: палец с кнопки уже убрали. */
export async function askForMicrophone(): Promise<boolean> {
  if ((await getRecordingPermissionsAsync()).granted) return true;
  if ((await requestRecordingPermissionsAsync()).granted) return false;
  throw new Error(
    t('Нет доступа к микрофону. Разрешите его в настройках телефона'),
  );
}

export async function startVoice(): Promise<Recording> {
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  const recorder = new AudioModule.AudioRecorder(OPTIONS);
  await recorder.prepareToRecordAsync();
  recorder.record();

  const clock = startClock();
  const levels: number[] = [];
  const timer = setInterval(() => {
    // Громкость приходит в децибелах: 0 громче всего, -160 тишина
    levels.push(10 ** ((recorder.getStatus().metering ?? -160) / 20));
  }, SAMPLE_MS);

  const stop = async () => {
    clock.stop();
    clearInterval(timer);
    try {
      await recorder.stop();
      return recorder.uri;
    } finally {
      recorder.release();
      setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  };

  return {
    seconds: clock.seconds,
    cancel: () => void stop().then(discard, () => undefined),
    finish: async () => {
      const uri = await stop();
      const duration = clock.seconds();
      if (!uri || duration < MIN_SECONDS) {
        discard(uri);
        return null;
      }
      return createDraft(uri, {
        kind: 'voice',
        name: `${t('Голосовое сообщение')}.m4a`,
        type: 'audio/mp4',
        duration,
        waveform: toWaveform(levels),
      });
    },
  };
}

function discard(uri: string | null): void {
  if (uri) createDraft(uri, { kind: 'file', name: '', type: '' }).release();
}

/** Сжимает замеры громкости до столбиков от 0 до 100. */
function toWaveform(levels: number[]): number[] {
  const loudest = Math.max(...levels, 0.01);
  const count = Math.min(BARS, levels.length);
  return Array.from({ length: count }, (_, index) => {
    const from = Math.floor((index * levels.length) / count);
    const to = Math.floor(((index + 1) * levels.length) / count);
    return Math.round((Math.max(...levels.slice(from, to)) / loudest) * 100);
  });
}
