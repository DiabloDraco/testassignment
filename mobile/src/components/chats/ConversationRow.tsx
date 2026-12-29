import {
  chatName,
  type Conversation,
  conversationPreview,
  formatListTime,
  typingText,
} from '@chat/shared';
import { useRouter } from 'expo-router';
import type { GestureResponderEvent } from 'react-native';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { Badge } from '../ui/Badge';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { Row } from '../ui/Row';

interface Props {
  conversation: Conversation;
  onMenu: (conversation: Conversation, event: GestureResponderEvent) => void;
}

export function ConversationRow({ conversation, onMenu }: Props) {
  const t = useT();
  const router = useRouter();
  const { me } = useChat();
  const { id, lastMessage, unreadCount } = conversation;
  const typing = useChatState((state) => state.typing[id]);

  return (
    <Row
      avatar={<ConversationAvatar conversation={conversation} showOnline />}
      title={chatName(conversation)}
      time={lastMessage ? formatListTime(lastMessage.createdAt) : undefined}
      text={
        typing
          ? typingText(conversation, typing)
          : conversationPreview(conversation, me).replace(/\s+/g, ' ')
      }
      accent={Boolean(typing)}
      badge={
        <Badge
          count={unreadCount}
          label={t('Непрочитанных: {count}', { count: unreadCount })}
        />
      }
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
      onLongPress={(event) => onMenu(conversation, event)}
    />
  );
}
