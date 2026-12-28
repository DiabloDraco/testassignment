import { useNavigate } from 'react-router';
import { useChat } from '../stores/chat-store';
import { useAction } from './use-action';

/** Переход в «Избранное». open вернёт false, если открыть не вышло. */
export function useOpenSaved() {
  const { client } = useChat();
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  const open = () =>
    run(async () => {
      await navigate(`/c/${await client.openSaved()}`);
    });

  return { busy, error, open };
}
