import type { Session } from '@chat/shared';
import { type ReactNode, useEffect, useState } from 'react';
import { createChatClient } from '../services/chat-service';
import { ChatContext } from './chat-store';
import { dropSession, updateProfile } from './session-store';

interface Props {
  session: Session;
  children: ReactNode;
}

/** Одно соединение на вход. При смене сессии App пересоздаёт провайдер по key. */
export function ChatProvider({ session, children }: Props) {
  const [client] = useState(() =>
    createChatClient(session, dropSession, updateProfile),
  );

  useEffect(() => {
    client.start();
    return () => client.stop();
  }, [client]);

  return (
    <ChatContext value={{ client, me: session.user }}>{children}</ChatContext>
  );
}
