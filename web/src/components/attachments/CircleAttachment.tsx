import { type Attachment, formatDuration } from '@chat/shared';
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { playAlone } from '../../services/playback';
import { useT } from '../../stores/settings-store';
import { attachmentUrl } from '../../utils/attachment-url';
import { MutedIcon, PlayIcon } from '../ui/icons';

interface Props {
  attachment: Attachment;
  upload: ReactNode;
  /** Играть со звуком сразу, а не после нажатия */
  withSound?: boolean;
}

/**
 * Кружок. Пока он на экране, крутится без звука, а по нажатию играет
 * с начала и со звуком.
 */
export function CircleAttachment({ attachment, upload, withSound }: Props) {
  const t = useT();
  const { duration = 0 } = attachment;
  const url = attachmentUrl(attachment);
  const video = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(Boolean(withSound));
  const [paused, setPaused] = useState(true);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const element = video.current!;
    if (sound || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Браузер может запретить автозапуск: тогда останется первый кадр
      if (entry?.isIntersecting) element.play().catch(() => undefined);
      else element.pause();
    });
    observer.observe(element);
    return () => observer.disconnect();
    // url: после отправки локальный адрес меняется, и видео надо запустить снова
  }, [sound, url]);

  // Элемент уходит со страницы, но звук без этого продолжился бы
  useEffect(() => {
    const element = video.current;
    return () => element?.pause();
  }, []);

  const mute = (muted: boolean) => {
    const element = video.current!;
    element.muted = muted;
    element.loop = muted;
    element.currentTime = 0;
    setTime(0);
    setSound(!muted);
  };

  const toggle = () => {
    const element = video.current!;
    if (sound && !element.paused) return element.pause();
    if (!sound) mute(false);
    playAlone(element).catch(() => mute(true));
  };

  // Открыли крупно: это уже было нажатие, второе не нужно
  useEffect(() => {
    if (!withSound) return;
    playAlone(video.current!).catch(() => {
      // Не дал браузер или успели закрыть: останется кнопка
    });
  }, [withSound]);

  const played = sound && duration ? Math.min(1, time / duration) : 0;
  const waiting = sound && paused;
  return (
    <div
      className="circle"
      style={{ '--played': `${played * 100}%` } as CSSProperties}
    >
      <button
        type="button"
        className="circle-open"
        aria-label={
          sound && !paused ? t('Пауза') : t('Смотреть видеосообщение')
        }
        onClick={toggle}
      >
        <video
          ref={video}
          // Сдвиг по времени: без него Safari не показывает первый кадр
          src={`${url}#t=0.001`}
          preload="metadata"
          muted={!withSound}
          loop={!withSound}
          playsInline
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onEnded={() => mute(true)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        />
        {waiting && !upload && (
          <span className="round">
            <PlayIcon />
          </span>
        )}
      </button>
      {upload}
      <span className="circle-time">
        {formatDuration(sound ? time : duration)}
        {!sound && <MutedIcon />}
      </span>
    </div>
  );
}
