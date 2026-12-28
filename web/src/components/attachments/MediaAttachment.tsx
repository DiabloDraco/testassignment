import { type Attachment, formatDuration } from '@chat/shared';
import { type ReactNode, useState } from 'react';
import { useT } from '../../stores/settings-store';
import { attachmentUrl } from '../../utils/attachment-url';
import { PlayIcon } from '../ui/icons';
import { MediaViewer } from './MediaViewer';

const MAX_WIDTH = 340;
const MAX_HEIGHT = 400;
const MIN_WIDTH = 140;

/** Размер известен заранее, поэтому лента не прыгает, пока фото грузится. */
function fit({ width = 320, height = 240 }: Attachment) {
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  return {
    width: Math.max(MIN_WIDTH, Math.round(width * scale)),
    height: Math.max(MIN_WIDTH / 2, Math.round(height * scale)),
  };
}

interface Props {
  attachment: Attachment;
  upload: ReactNode;
  /** Квадратная плитка: размер задаёт сетка */
  tile?: boolean;
}

export function MediaAttachment({ attachment, upload, tile }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { width, height } = fit(attachment);
  const url = attachmentUrl(attachment);
  const video = attachment.kind === 'video';

  return (
    <div
      className="media"
      style={
        tile
          ? { aspectRatio: 1 }
          : { width, aspectRatio: `${width} / ${height}` }
      }
    >
      <button
        type="button"
        className="media-open"
        aria-label={video ? t('Смотреть видео') : t('Открыть фото')}
        onClick={() => setOpen(true)}
      >
        {video ? (
          // Сдвиг по времени: без него Safari не показывает первый кадр
          <video src={`${url}#t=0.001`} preload="metadata" muted playsInline />
        ) : (
          <img src={url} alt="" loading="lazy" />
        )}
        {video && !upload && (
          <span className="round">
            <PlayIcon />
          </span>
        )}
        {video && attachment.duration !== undefined && (
          <span className="media-duration">
            {formatDuration(attachment.duration)}
          </span>
        )}
      </button>
      {upload}
      {open && (
        <MediaViewer attachment={attachment} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}
