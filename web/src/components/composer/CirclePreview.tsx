import type { CSSProperties } from 'react';
import { CIRCLE_MAX_SECONDS } from '../../services/circle-recorder';
import { useT } from '../../stores/settings-store';

interface Props {
  stream: MediaStream;
  seconds: number;
}

/** Что сейчас снимает камера. Кольцо показывает, сколько времени прошло. */
export function CirclePreview({ stream, seconds }: Props) {
  const t = useT();
  const played = `${(seconds / CIRCLE_MAX_SECONDS) * 100}%`;
  return (
    <div className="circle-overlay">
      <div className="circle" style={{ '--played': played } as CSSProperties}>
        <video
          ref={(video) => {
            if (video && video.srcObject !== stream) video.srcObject = stream;
          }}
          aria-label={t('Изображение с камеры')}
          autoPlay
          muted
          playsInline
        />
      </div>
    </div>
  );
}
