import { type RefObject, useCallback, useEffect, useState } from 'react';
import { useChat } from '../stores/chat-store';

/** Переход к сообщению по id. Если оно далеко, сначала догружает историю. */
export function useMessageJump(
  conversationId: string,
  scroller: RefObject<HTMLElement | null>,
  onMissing: () => void,
) {
  const { client } = useChat();
  // Объект, а не число: повторное нажатие на ту же цитату тоже должно сработать
  const [target, setTarget] = useState<{ id: number } | null>(null);

  useEffect(() => {
    if (!target) return;
    const bubble = scroller.current?.querySelector(
      `[data-message-id="${target.id}"]`,
    );
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    bubble?.scrollIntoView({
      block: 'center',
      behavior: calm ? 'auto' : 'smooth',
    });
    bubble?.animate(
      [
        { filter: 'brightness(0.8)' },
        { filter: 'brightness(0.8)', offset: 0.6 },
        { filter: 'none' },
      ],
      1_500,
    );
  }, [target, scroller]);

  return useCallback(
    async (id: number) => {
      if (await client.reveal(conversationId, id)) setTarget({ id });
      else onMissing();
    },
    [client, conversationId, onMissing],
  );
}
