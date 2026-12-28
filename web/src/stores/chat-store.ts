import type { ChatClient, ChatState, User } from '@chat/shared';
import { createContext, use, useSyncExternalStore } from 'react';

export interface ChatContextValue {
  client: ChatClient;
  me: User;
}

export const ChatContext = createContext<ChatContextValue | null>(null);

/** Действия чата и текущий пользователь. На изменения состояния не подписывает. */
export function useChat(): ChatContextValue {
  const value = use(ChatContext);
  if (!value) throw new Error('useChat работает только внутри ChatProvider');
  return value;
}

/**
 * Подписка на часть состояния: компонент перерисуется, только когда изменится
 * результат selector. Новый объект при каждом вызове возвращать нельзя.
 */
export function useChatState<T>(selector: (state: ChatState) => T): T {
  const { client } = useChat();
  return useSyncExternalStore(client.subscribe, () =>
    selector(client.getState()),
  );
}
