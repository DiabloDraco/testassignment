import { type Attachment, formatDuration } from '@chat/shared';
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { attachmentSource } from '@/services/attachment-source';
import { forgetPlayer, playAlone } from '@/services/playback';

const UPDATE_MS = 100;

/** Проигрывание голосового. Плеер появляется только по первому нажатию. */
export function useVoicePlayer(attachment: Attachment) {
  const { duration = 0, url } = attachment;
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  // Сообщение ушло с экрана или получило адрес на сервере: старый плеер не нужен
  useEffect(
    () => () => {
      const current = player.current;
      player.current = null;
      if (!current) return;
      forgetPlayer(current);
      current.remove();
      setPlaying(false);
      setTime(0);
    },
    [url],
  );

  const create = () => {
    const next = createAudioPlayer(attachmentSource(attachment), {
      updateInterval: UPDATE_MS,
    });
    next.addListener('playbackStatusUpdate', (status) => {
      if (player.current !== next) return;
      if (status.didJustFinish) {
        next.pause();
        void next.seekTo(0);
        setPlaying(false);
        setTime(0);
        return;
      }
      setPlaying(status.playing);
      if (status.playing) setTime(status.currentTime);
    });
    player.current = next;
    return next;
  };

  return {
    playing,
    /** Начали слушать и не дослушали */
    started: playing || time > 0,
    time: Math.min(time, duration),
    duration,
    /** Пока слушают, сколько прошло, иначе вся длительность */
    clock: formatDuration(playing || time ? time : duration),
    toggle: () => {
      const current = player.current ?? create();
      if (playing) current.pause();
      else playAlone(current);
    },
    seek: (next: number) => {
      void (player.current ?? create()).seekTo(next);
      setTime(next);
    },
  };
}
