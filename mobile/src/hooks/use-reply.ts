import type { Message, Thread } from '@chat/shared';
import { useCallback, useState } from 'react';

/** На какое сообщение сейчас отвечают. */
export function useReply(thread?: Thread) {
  const [chosen, setChosen] = useState<Message | null>(null);
  // Пока писали ответ, исходное сообщение могли удалить
  const replyTo =
    chosen && thread?.messages.some(({ id }) => id === chosen.id)
      ? chosen
      : undefined;

  return {
    replyTo,
    start: useCallback((message: Message) => setChosen(message), []),
    cancel: useCallback(() => setChosen(null), []),
  };
}
