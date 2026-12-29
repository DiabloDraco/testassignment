import type { User } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useChat } from '@/stores/chat-store';
import { errorText } from '@/utils/error-text';

const SEARCH_DELAY_MS = 250;

/** Поиск людей с задержкой, чтобы не спрашивать сервер на каждую букву. */
export function usePeople(query: string) {
  const { client } = useChat();
  const [people, setPeople] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let outdated = false;
    const timer = setTimeout(async () => {
      try {
        const found = await client.searchUsers(query);
        if (outdated) return;
        setPeople(found);
        setError(null);
      } catch (reason) {
        if (!outdated) setError(errorText(reason));
      }
    }, SEARCH_DELAY_MS);
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [client, query]);

  return { people, error };
}

/** Переход в личный диалог с человеком. */
export function useOpenDialog(onPicked?: () => void) {
  const { client } = useChat();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const openDialog = async (user: User) => {
    try {
      const id = await client.openDirect(user.id);
      onPicked?.();
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  return { error, openDialog };
}

/** Поиск людей и переход в диалог с выбранным человеком. */
export function usePeopleSearch(query: string, onPicked: () => void) {
  const { people, error } = usePeople(query);
  const dialog = useOpenDialog(onPicked);

  return {
    people,
    error: error ?? dialog.error,
    openDialog: dialog.openDialog,
  };
}
