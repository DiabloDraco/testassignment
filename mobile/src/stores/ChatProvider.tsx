import { type ReactNode, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { createChatClient } from '@/services/chat-service';
import type { StoredSession } from '@/services/session-storage';
import { ChatContext } from './chat-store';
import { dropSession, updateProfile } from './session-store';

interface Props {
  session: StoredSession;
  children: ReactNode;
}

/** Одно соединение на вход. При смене сессии провайдер пересоздают по key. */
export function ChatProvider({ session, children }: Props) {
  const [client] = useState(() =>
    createChatClient(session, dropSession, updateProfile),
  );

  useEffect(() => {
    client.start();
    // Пока приложение свёрнуто, Android может усыпить сокет: догоняем пропущенное
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void client.refresh();
    });
    return () => {
      subscription.remove();
      client.stop();
    };
  }, [client]);

  return (
    <ChatContext value={{ client, me: session.user }}>{children}</ChatContext>
  );
}
