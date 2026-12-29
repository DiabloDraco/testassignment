import type { ThreadMessage } from '@chat/shared';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import type { FlatList } from 'react-native';
import { useChat } from '@/stores/chat-store';

const HIGHLIGHT_MS = 1_500;
const SETTLE_MS = 100;

interface ScrollFailure {
  index: number;
  averageItemLength: number;
}

/** Переход к сообщению по id. Если оно далеко, сначала догружает историю. */
export function useMessageJump(
  conversationId: string,
  list: RefObject<FlatList<ThreadMessage> | null>,
  newestFirst: ThreadMessage[],
  onMissing: () => void,
) {
  const { client } = useChat();
  // Объект, а не число: повторное нажатие на ту же цитату тоже должно сработать
  const [target, setTarget] = useState<{ id: number } | null>(null);
  const [highlighted, setHighlighted] = useState<number | null>(null);

  useEffect(() => {
    if (!target) return;
    const index = newestFirst.findIndex(({ id }) => id === target.id);
    if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: 0.5 });
    setHighlighted(target.id);
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
    // Новое сообщение в ленте не должно прокручивать её ещё раз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const jump = useCallback(
    async (id: number) => {
      if (await client.reveal(conversationId, id)) setTarget({ id });
      else onMissing();
    },
    [client, conversationId, onMissing],
  );

  /** До сообщения ещё не долистали, и его высота неизвестна: идём примерно. */
  const onScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: ScrollFailure) => {
      list.current?.scrollToOffset({
        offset: index * averageItemLength,
        animated: false,
      });
      setTimeout(
        () => list.current?.scrollToIndex({ index, viewPosition: 0.5 }),
        SETTLE_MS,
      );
    },
    [list],
  );

  return { jump, highlighted, onScrollToIndexFailed };
}
