import { useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

export function ConnectionNotice() {
  const t = useT();
  // До первой загрузки списка о связи не сообщаем
  const offline = useChatState(
    (state) => !state.connected && state.conversations !== null,
  );
  if (!offline) return null;

  return (
    <p className="notice" role="status">
      {t('Нет связи, переподключаемся…')}
    </p>
  );
}
