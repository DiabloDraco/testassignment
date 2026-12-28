import type { Thread } from '@chat/shared';
import { useEffect, useRef } from 'react';
import { useChat } from '../stores/chat-store';

/** Прокрутка ленты: к своему новому сообщению и подгрузка истории сверху. */
export function useMessageScroll(id: string, { messages, hasMore }: Thread) {
  const { client, me } = useChat();
  const scroller = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const lastClientId = messages.at(-1)?.clientId;
  const lastIsMine = messages.at(-1)?.senderId === me.id;

  // Своё новое сообщение всегда должно быть видно
  useEffect(() => {
    if (lastIsMine) scroller.current?.scrollTo({ top: 0 });
  }, [lastClientId, lastIsMine]);

  useEffect(() => {
    if (!hasMore || !top.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && void client.loadOlder(id),
      { root: scroller.current, rootMargin: '400px' },
    );
    observer.observe(top.current);
    return () => observer.disconnect();
    // messages.length: после загрузки проверяем, не нужна ли ещё страница
  }, [client, id, hasMore, messages.length]);

  return { scroller, top };
}
