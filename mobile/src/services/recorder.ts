import type { AttachmentDraft } from '@chat/shared';

export const MIN_SECONDS = 0.5;

export type RecordKind = 'voice' | 'circle';

/** Запись, которой управляет человек: голосовое или кружок. */
export interface Recording {
  seconds: () => number;
  /** null, если запись вышла слишком короткой */
  finish: () => Promise<AttachmentDraft | null>;
  cancel: () => void;
}

/** Считает секунды и останавливается по stop. */
export function startClock() {
  const startedAt = Date.now();
  let duration: number | null = null;
  const seconds = () => duration ?? (Date.now() - startedAt) / 1000;
  return {
    seconds,
    stop: () => {
      duration ??= seconds();
    },
  };
}
