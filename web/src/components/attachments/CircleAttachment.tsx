import { type Attachment, attachmentParts, formatDuration } from '@chat/shared';
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { playAlone } from '../../services/playback';
import { useT } from '../../stores/settings-store';
import { attachmentUrl } from '../../utils/attachment-url';
import { MutedIcon, PlayIcon } from '../ui/icons';

function freeze(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d')?.drawImage(video, 0, 0);
}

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
  // Камеру переворачивали: видео несколько, и играют они подряд
  const parts = attachmentParts(attachment);
  const [part, setPart] = useState(0);
  const url = attachmentUrl(parts[part] ?? attachment);
  const before = parts
    .slice(0, part)
    .reduce((sum, { duration = 0 }) => sum + duration, 0);
  /** Последний кадр: виден, пока загружается следующее видео */
  const frame = useRef<HTMLCanvasElement>(null);
  /** Следующее видео включаем сами: нажатия уже не будет */
  const continued = useRef(false);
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
    // url: после отправки или на следующей части видео надо запустить снова
  }, [sound, url]);

  useEffect(() => {
    if (!continued.current) return;
    continued.current = false;
    playAlone(video.current!).catch(() => setPaused(true));
  }, [url]);

  // Элемент уходит со страницы, но звук без этого продолжился бы
  useEffect(() => {
    const element = video.current;
    return () => element?.pause();
  }, []);

  const mute = (muted: boolean) => {
    const element = video.current!;
    element.muted = muted;
    element.currentTime = 0;
    setTime(0);
    setPart(0);
    setSound(!muted);
  };

  const toggle = () => {
    const element = video.current!;
    if (sound && !element.paused) return element.pause();
    // Сразу: адрес должен смениться до того, как видео запустят
    if (!sound) flushSync(() => mute(false));
    playAlone(element).catch(() => mute(true));
  };

  const finish = () => {
    const last = part === parts.length - 1;
    if (sound && last) return mute(true);
    if (parts.length > 1) freeze(video.current!, frame.current!);
    continued.current = sound;
    setTime(0);
    setPart(last ? 0 : part + 1);
  };

  // Открыли крупно: это уже было нажатие, второе не нужно
  useEffect(() => {
    if (!withSound) return;
    playAlone(video.current!).catch(() => {
      // Не дал браузер или успели закрыть: останется кнопка
    });
  }, [withSound]);

  const played =
    sound && duration ? Math.min(1, (before + time) / duration) : 0;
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
        <canvas ref={frame} aria-hidden />
        <video
          ref={video}
          // Сдвиг по времени: без него Safari не показывает первый кадр
          src={`${url}#t=0.001`}
          preload="metadata"
          muted={!withSound}
          loop={!sound && parts.length === 1}
          playsInline
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onEnded={finish}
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
        {formatDuration(sound ? before + time : duration)}
        {!sound && <MutedIcon />}
      </span>
    </div>
  );
}
