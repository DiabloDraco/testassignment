import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useChat, useChatState } from '@/stores/chat-store';

/**
 * Загружает диалог, пока он на экране.
 * @returns missing: true, если такого диалога нет
 */
export function useOpenConversation(id: string) {
  const { client } = useChat();
  const router = useRouter();
  const [missing, setMissing] = useState(false);
  const conversation = useChatState((state) =>
    state.conversations?.find((c) => c.id === id),
  );

  useEffect(() => {
    void client.openConversation(id).then((exists) => setMissing(!exists));
  }, [client, id]);

  // Диалог был на экране и исчез: его удалили здесь или на другом устройстве
  const shown = useRef(false);
  useEffect(() => {
    if (conversation) shown.current = true;
    else if (shown.current) router.dismissTo('/');
  }, [conversation, router]);

  return { conversation, missing };
}
