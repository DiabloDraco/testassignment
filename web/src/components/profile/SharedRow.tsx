import {
  type Attachment,
  attachmentParts,
  authorName,
  type Conversation,
  formatDay,
  formatDuration,
  formatSize,
} from '@chat/shared';
import { type CSSProperties, type ReactNode, useState } from 'react';
import type { SharedMessage } from '../../hooks/use-shared-attachments';
import { useVoicePlayer } from '../../hooks/use-voice-player';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { attachmentUrl, downloadUrl } from '../../utils/attachment-url';
import { CircleViewer } from '../attachments/CircleViewer';
import { FileIcon, PauseIcon, PlayIcon } from '../ui/icons';

interface Props {
  message: SharedMessage;
  conversation: Conversation;
}

/** Строка списка: у голосовых, кружков и файлов она одинаковая. */
export function SharedRow({ message, conversation }: Props) {
  const t = useT();
  const { me } = useChat();
  const { attachment, senderId, createdAt } = message;
  const props = {
    attachment,
    author:
      senderId === me.id ? t('Вы') : authorName(conversation, message, me),
    day: formatDay(createdAt),
  };
  if (attachment.kind === 'voice') return <VoiceRow {...props} />;
  if (attachment.kind === 'circle') return <CircleRow {...props} />;
  return <FileRow {...props} />;
}

interface RowProps {
  attachment: Attachment;
  author: string;
  day: string;
}

function VoiceRow({ attachment, author, day }: RowProps) {
  const t = useT();
  const player = useVoicePlayer(attachment);
  const { playing, started, time, duration } = player;
  return (
    <div className="shared-row">
      <button
        type="button"
        className="shared-open"
        aria-label={`${playing ? t('Пауза') : t('Слушать голосовое')}: ${author}, ${day}`}
        onClick={player.toggle}
      >
        <span className="round">{playing ? <PauseIcon /> : <PlayIcon />}</span>
        <Lines
          title={author}
          day={day}
          note={`${t('Голосовое сообщение')}, ${player.clock}`}
        />
      </button>
      {started && (
        <input
          type="range"
          className="shared-seek"
          aria-label={t('Перемотка')}
          min={0}
          max={duration}
          step={0.1}
          value={time}
          aria-valuetext={formatDuration(time)}
          style={
            {
              '--played': `${duration ? (time / duration) * 100 : 0}%`,
            } as CSSProperties
          }
          onChange={(event) => player.seek(event.target.valueAsNumber)}
        />
      )}
      <audio {...player.audioProps} />
    </div>
  );
}

function CircleRow({ attachment, author, day }: RowProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="shared-row">
      <button
        type="button"
        className="shared-open"
        aria-label={`${t('Смотреть видеосообщение')}: ${author}, ${day}`}
        onClick={() => setOpen(true)}
      >
        <span className="round shared-circle">
          {/* Сдвиг по времени: без него Safari не показывает первый кадр */}
          <video
            src={`${attachmentUrl(attachmentParts(attachment)[0]!)}#t=0.001`}
            preload="metadata"
            muted
            playsInline
          />
          <PlayIcon />
        </span>
        <Lines
          title={author}
          day={day}
          note={`${t('Видеосообщение')}, ${formatDuration(attachment.duration ?? 0)}`}
        />
      </button>
      {open && (
        <CircleViewer attachment={attachment} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}

function FileRow({ attachment, author, day }: RowProps) {
  const t = useT();
  return (
    <div className="shared-row">
      <a
        className="shared-open"
        href={downloadUrl(attachment)}
        download={attachment.name}
        title={t('Скачать')}
      >
        <span className="round">
          <FileIcon />
        </span>
        <Lines
          title={attachment.name}
          day={day}
          note={`${author}, ${formatSize(attachment.size)}`}
        />
      </a>
    </div>
  );
}

function Lines({
  title,
  day,
  note,
}: {
  title: string;
  day: string;
  note: ReactNode;
}) {
  return (
    <>
      <span className="shared-title">{title}</span>
      <time className="shared-day">{day}</time>
      <span className="shared-note">{note}</span>
    </>
  );
}
