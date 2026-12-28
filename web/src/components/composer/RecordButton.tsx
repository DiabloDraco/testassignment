import type { KeyboardEvent, PointerEvent } from 'react';
import type { RecordKind } from '../../services/recorder';
import { useT } from '../../stores/settings-store';
import { CircleVideoIcon, LockIcon, MicIcon } from '../ui/icons';

interface Props {
  kind: RecordKind;
  /** Идёт запись, кнопку держат */
  recording: boolean;
  onPress: (x: number, y: number) => void;
}

export function RecordButton({ kind, recording, onPress }: Props) {
  const t = useT();
  const label =
    kind === 'voice'
      ? t(
          'Голосовое: удерживайте, чтобы записать, нажмите, чтобы перейти к кружку',
        )
      : t(
          'Кружок: удерживайте, чтобы записать, нажмите, чтобы перейти к голосовому',
        );

  return (
    <button
      type="button"
      className={recording ? 'send record recording-now' : 'send record'}
      aria-label={label}
      title={recording ? undefined : label}
      onPointerDown={(event: PointerEvent) => {
        if (event.isPrimary && event.button === 0)
          onPress(event.clientX, event.clientY);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) onPress(0, 0);
      }}
      // Долгое касание иначе откроет меню браузера
      onContextMenu={(event) => event.preventDefault()}
    >
      {kind === 'voice' ? <MicIcon /> : <CircleVideoIcon />}
      {recording && (
        <span className="record-lock" aria-hidden="true">
          <LockIcon />
        </span>
      )}
    </button>
  );
}
