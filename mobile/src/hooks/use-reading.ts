import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useChat } from '@/stores/chat-store';

/** Прочитанным считаем только то, что видно на экране открытого приложения. */
export function useReading(conversationId: string, visible: boolean) {
  const { client } = useChat();
  useFocusEffect(
    useCallback(() => {
      if (!visible) return;
      client.setActive(conversationId);
      const subscription = AppState.addEventListener('change', (status) =>
        client.setActive(status === 'active' ? conversationId : null),
      );
      return () => {
        subscription.remove();
        client.setActive(null);
      };
    }, [client, conversationId, visible]),
  );
}
