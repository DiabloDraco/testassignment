import { type Attachment, formatDuration } from '@chat/shared';
import { useEffect, useRef, useState } from 'react';
import { playAlone } from '../services/playback';
import { attachmentUrl } from '../utils/attachment-url';

/** Проигрывание голосового. audioProps отдаём элементу <audio>. */
export function useVoicePlayer(attachment: Attachment) {
  const { duration = 0 } = attachment;
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  // Элемент уходит со страницы, но звук без этого продолжился бы
  useEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  return {
    playing,
    /** Начали слушать и не дослушали */
    started: playing || time > 0,
    time: Math.min(time, duration),
    duration,
    /** Пока слушают, сколько прошло, иначе вся длительность */
    clock: formatDuration(playing || time ? time : duration),
    toggle: () => {
      const element = audio.current!;
      if (!element.paused) return element.pause();
      playAlone(element).catch(() => setPlaying(false));
    },
    seek: (next: number) => {
      audio.current!.currentTime = next;
      setTime(next);
    },
    audioProps: {
      ref: audio,
      src: attachmentUrl(attachment),
      preload: 'none',
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => setTime(0),
      onTimeUpdate: () => {
        const element = audio.current;
        if (element && !element.ended) setTime(element.currentTime);
      },
    } as const,
  };
}
