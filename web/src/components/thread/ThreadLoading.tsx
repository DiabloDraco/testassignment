import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

/** Вместо ленты, пока переписка грузится или если загрузить не вышло. */
export function ThreadLoading({ id }: { id: string }) {
  const t = useT();
  const { client } = useChat();
  const error = useChatState((state) => state.error);

  return (
    <div className="placeholder">
      {error ? (
        <>
          <p>{error}</p>
          <button
            className="link"
            onClick={() => void client.openConversation(id)}
          >
            {t('Повторить')}
          </button>
        </>
      ) : (
        <p>{t('Загружаем переписку…')}</p>
      )}
    </div>
  );
}
