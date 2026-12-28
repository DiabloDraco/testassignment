import { type Attachment, formatDuration } from '@chat/shared';
import type { ReactNode } from 'react';
import { useVoicePlayer } from '../../hooks/use-voice-player';
import { useT } from '../../stores/settings-store';
import { PauseIcon, PlayIcon } from '../ui/icons';

const FLAT = Array.from({ length: 48 }, () => 0);

interface Props {
  attachment: Attachment;
  upload: ReactNode;
}

export function VoiceAttachment({ attachment, upload }: Props) {
  const t = useT();
  const { waveform = FLAT } = attachment;
  const player = useVoicePlayer(attachment);
  const { playing, time, duration } = player;
  const played = duration ? time / duration : 0;

  return (
    <div className="voice">
      {upload || (
        <button
          type="button"
          className="round"
          aria-label={playing ? t('Пауза') : t('Слушать голосовое')}
          onClick={player.toggle}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      )}
      <div className="voice-wave">
        {waveform.map((level, index) => (
          <i
            // Столбики не меняются местами, поэтому номер годится как ключ
            key={index}
            className={index / waveform.length < played ? 'played' : undefined}
            style={{ height: `${Math.max(10, level)}%` }}
          />
        ))}
        <input
          type="range"
          aria-label={t('Перемотка')}
          min={0}
          max={duration}
          step={0.1}
          value={time}
          aria-valuetext={formatDuration(time)}
          onChange={(event) => player.seek(event.target.valueAsNumber)}
        />
      </div>
      <small>{player.clock}</small>
      <audio {...player.audioProps} />
    </div>
  );
}
