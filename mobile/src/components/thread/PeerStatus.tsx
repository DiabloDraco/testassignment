import {
  type Conversation,
  conversationStatus,
  typingText,
} from '@chat/shared';
import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Label } from '../ui/Label';

export function PeerStatus({ conversation }: { conversation: Conversation }) {
  const t = useT();
  const colors = useColors();
  const { id, saved, peer } = conversation;
  const connected = useChatState((state) => state.connected);
  const typing = useChatState((state) => state.typing[id]);
  if (saved && connected) return null;

  const accent = connected && (typing || peer.online);
  return (
    <Label
      size={14}
      numberOfLines={1}
      color={accent ? colors.accent : colors.hint}
    >
      {!connected
        ? t('ждём соединения…')
        : typing
          ? typingText(conversation, typing)
          : conversationStatus(conversation)}
    </Label>
  );
}
