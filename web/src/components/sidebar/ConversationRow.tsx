import {
  chatName,
  type Conversation,
  conversationPreview,
  formatListTime,
  typingText,
} from '@chat/shared';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { ConversationAvatar } from '../ui/ConversationAvatar';

interface Props {
  conversation: Conversation;
  active: boolean;
  onMenu: (conversation: Conversation, event: MouseEvent) => void;
}

export function ConversationRow({ conversation, active, onMenu }: Props) {
  const t = useT();
  const { me } = useChat();
  const typing = useChatState((state) => state.typing[conversation.id]);
  const { lastMessage, unreadCount } = conversation;

  return (
    <Link
      className="row"
      title={chatName(conversation)}
      to={`/c/${conversation.id}`}
      aria-current={active ? 'page' : undefined}
      onContextMenu={(event) => onMenu(conversation, event)}
    >
      <ConversationAvatar conversation={conversation} />
      <span className="row-name">{chatName(conversation)}</span>
      {lastMessage && (
        <time className="row-time" dateTime={lastMessage.createdAt}>
          {formatListTime(lastMessage.createdAt)}
        </time>
      )}
      <span className={typing ? 'row-text typing' : 'row-text'}>
        {typing
          ? typingText(conversation, typing)
          : conversationPreview(conversation, me)}
      </span>
      {unreadCount > 0 && (
        <span
          className="badge"
          aria-label={t('Непрочитанных: {count}', { count: unreadCount })}
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
