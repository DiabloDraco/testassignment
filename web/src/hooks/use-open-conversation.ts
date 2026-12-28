import { useEffect, useState } from 'react';
import { useChat } from '../stores/chat-store';

/**
 * Загружает диалог и отмечает его прочитанным, пока он на экране.
 * @returns missing: true, если такого диалога нет
 */
export function useOpenConversation(id: string) {
  const { client } = useChat();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    void client.openConversation(id).then((exists) => setMissing(!exists));
    // Прочитанным считаем только то, что на видимой вкладке
    const update = () => client.setActive(document.hidden ? null : id);
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      client.setActive(null);
    };
  }, [client, id]);

  return { missing };
}
