import {
  type Attachment,
  type AttachmentGroup,
  type Message,
  mergeMessages,
} from '@chat/shared';
import { useCallback, useEffect, useState } from 'react';
import { useChat, useChatState } from '@/stores/chat-store';
import { errorText } from '@/utils/error-text';

export type SharedMessage = Message & { attachment: Attachment };

const GROUP_OF: Record<Attachment['kind'], AttachmentGroup> = {
  image: 'media',
  video: 'media',
  file: 'files',
  voice: 'voice',
  circle: 'voice',
};

/** Вложения диалога от новых к старым. Старые догружает loadMore. */
export function useSharedAttachments(
  conversationId: string,
  group: AttachmentGroup,
) {
  const { client } = useChat();
  // Отсюда берём то, что пришло, пока профиль открыт
  const thread = useChatState((state) => state.threads[conversationId]);
  const [loaded, setLoaded] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    (before?: number) =>
      client
        .sharedAttachments(conversationId, group, before)
        .then((page) => {
          setLoaded((current) => [...page.messages, ...current]);
          setHasMore(page.hasMore);
        })
        .catch((reason: unknown) => setError(errorText(reason)))
        .finally(() => setLoading(false)),
    [client, conversationId, group],
  );

  // Первую страницу просит само открытие вкладки
  useEffect(() => void load(), [load]);

  const items = mergeMessages(thread?.messages ?? [], loaded)
    .filter(
      (message): message is SharedMessage =>
        message.id !== null &&
        message.attachment !== null &&
        GROUP_OF[message.attachment.kind] === group &&
        !client.isDeleted(message.id),
    )
    .reverse();

  return {
    items,
    hasMore,
    loading,
    error,
    loadMore: () => {
      setLoading(true);
      setError(null);
      void load(loaded[0]?.id);
    },
  };
}
