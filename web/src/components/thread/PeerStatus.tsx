import { type Conversation, formatPresence } from '@chat/shared';
import { useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

export function PeerStatus({ conversation }: { conversation: Conversation }) {
  const t = useT();
  const connected = useChatState((state) => state.connected);
  const typing = useChatState((state) =>
    Boolean(state.typing[conversation.id]),
  );

  if (conversation.saved && connected) return null;

  return (
    <p aria-live="polite">
      {!connected
        ? t('ждём соединения…')
        : typing
          ? t('печатает…')
          : formatPresence(conversation.peer)}
    </p>
  );
}
