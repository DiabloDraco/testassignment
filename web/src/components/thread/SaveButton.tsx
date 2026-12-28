import type { Message } from '@chat/shared';
import { useEffect, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { BookmarkIcon } from '../ui/icons';

const DONE_MS = 2_000;

/** Кладёт копию сообщения в «Избранное». */
export function SaveButton({ message }: { message: Message }) {
  const t = useT();
  const { client } = useChat();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), DONE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  const label =
    error ??
    (done ? t('Сохранено в «Избранное»') : t('Сохранить в «Избранное»'));

  return (
    <button
      type="button"
      className={done ? 'save done' : 'save'}
      aria-label={label}
      title={label}
      disabled={busy || done}
      onClick={() =>
        void run(() => client.forwardMessage(message.id)).then(setDone)
      }
    >
      <BookmarkIcon />
    </button>
  );
}
