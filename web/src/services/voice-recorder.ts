import { t } from '@chat/shared';
import { createDraft } from './attachment-drafts';
import { openDevice, record, type Recording } from './recorder';

// mp4 первым: его проигрывают все браузеры, включая старые Safari
const FORMATS = [
  'audio/mp4;codecs=mp4a.40.2',
  'audio/webm;codecs=opus',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];
const SAMPLE_MS = 50;
const BARS = 48;

export async function startVoice(): Promise<Recording> {
  const stream = await openDevice(
    { audio: true },
    {
      unsupported: t('Запись голоса работает только по https или на localhost'),
      missing: t('Микрофон не найден'),
      denied: t('Нет доступа к микрофону. Разрешите его в настройках браузера'),
    },
  );
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);

  const levels: number[] = [];
  const samples = new Float32Array(analyser.fftSize);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    levels.push(
      Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length),
    );
  }, SAMPLE_MS);

  const { seconds, cancel, finish } = record(stream, {
    formats: FORMATS,
    onRelease: () => {
      clearInterval(timer);
      void context.close();
    },
  });

  return {
    seconds,
    cancel,
    finish: async () => {
      const result = await finish();
      if (!result) return null;
      const { file, type, duration } = result;
      return createDraft(file, {
        kind: 'voice',
        name: t('Голосовое сообщение'),
        type,
        duration,
        waveform: toWaveform(levels),
      });
    },
  };
}

/** Сжимает замеры громкости до столбиков от 0 до 100. */
export function toWaveform(levels: number[]): number[] {
  const loudest = Math.max(...levels, 0.01);
  const count = Math.min(BARS, levels.length);
  return Array.from({ length: count }, (_, index) => {
    const from = Math.floor((index * levels.length) / count);
    const to = Math.floor(((index + 1) * levels.length) / count);
    return Math.round((Math.max(...levels.slice(from, to)) / loudest) * 100);
  });
}
