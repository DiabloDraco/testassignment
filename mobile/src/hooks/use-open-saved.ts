import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useChat } from '@/stores/chat-store';
import { showNotice } from '@/stores/notice-store';
import { errorText } from '@/utils/error-text';

/** Переход в «Избранное». open вернёт false, если открыть не вышло. */
export function useOpenSaved() {
  const { client } = useChat();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const open = async (): Promise<boolean> => {
    setBusy(true);
    try {
      const id = await client.openSaved();
      router.push({ pathname: '/chat/[id]', params: { id } });
      return true;
    } catch (error) {
      showNotice(errorText(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, open };
}
