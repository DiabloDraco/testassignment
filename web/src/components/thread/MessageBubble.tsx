import {
  formatTime,
  nameColor,
  type PendingMessage,
  type ThreadMessage,
  type User,
} from '@chat/shared';
import { memo, type MouseEvent } from 'react';
import { useT } from '../../stores/settings-store';
import { AttachmentContent } from '../attachments/AttachmentContent';
import { Avatar } from '../ui/Avatar';
import { Quote } from './Quote';
import { SaveButton } from './SaveButton';
import { Ticks } from './Ticks';

interface Props {
  message: ThreadMessage;
  mine: boolean;
  first: boolean;
  last: boolean;
  read: boolean;
  canSave: boolean;
  /** Чьё сообщение процитировано */
  quoteAuthor?: string;
  /** Чужое сообщение в группе: показываем, кто его написал */
  showAuthor: boolean;
  /** Автор, если он ещё в группе */
  member?: User;
  /** Нажали на цитату: id исходного сообщения */
  onQuote: (id: number) => void;
  onRetry: (message: PendingMessage) => void;
  onCancel: (message: PendingMessage) => void;
  onMenu: (message: ThreadMessage, event: MouseEvent) => void;
}

/** memo: новое сообщение не перерисовывает всю ленту. */
export const MessageBubble = memo(function MessageBubble({
  message,
  mine,
  first,
  last,
  read,
  canSave,
  quoteAuthor = '',
  showAuthor,
  member,
  onQuote,
  onRetry,
  onCancel,
  onMenu,
}: Props) {
  const t = useT();
  const failed = message.id === null && message.status === 'failed';
  const { attachment, forwardedFrom, replyTo, text } = message;
  const visual = attachment?.kind === 'image' || attachment?.kind === 'video';
  const named = showAuthor && first && attachment?.kind !== 'circle';
  const className = [
    'bubble',
    mine ? 'mine' : 'theirs',
    first && 'first',
    last && 'last',
    message.id === null && 'pending',
    visual && 'visual',
    attachment?.kind === 'circle' && 'has-circle',
    visual && !text && !forwardedFrom && !replyTo && !named && 'bare',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {/* tabIndex: нажатие на телефоне даёт фокус, и появляется «сохранить» */}
      <div
        className={className}
        tabIndex={-1}
        data-message-id={message.id}
        onContextMenu={(event) => onMenu(message, event)}
      >
        {showAuthor && last && (
          <Avatar user={member ?? formerMember(message)} />
        )}
        {named && (
          <span
            className="sender"
            style={{ color: nameColor(message.senderId) }}
          >
            {member?.displayName ?? message.senderName}
          </span>
        )}
        {forwardedFrom && (
          <span className="forwarded">
            {t('Переслано от: {name}', { name: forwardedFrom })}
          </span>
        )}
        {replyTo && (
          <button
            type="button"
            className="quote"
            onClick={() => onQuote(replyTo.id)}
          >
            <Quote quote={replyTo} author={quoteAuthor} />
          </button>
        )}
        <AttachmentContent
          message={message}
          onCancel={() => message.id === null && onCancel(message)}
        />
        {text && <span className="bubble-text">{text}</span>}
        <span className="bubble-meta">
          <time dateTime={message.createdAt}>
            {formatTime(message.createdAt)}
          </time>
          {mine && message.id !== null && <Ticks read={read} />}
        </span>
        {canSave && message.id !== null && <SaveButton message={message} />}
      </div>
      {failed && (
        <div className="retry">
          <button onClick={() => onRetry(message)}>
            {t('Не отправлено. Повторить')}
          </button>
          <button onClick={() => onCancel(message)}>{t('Удалить')}</button>
        </div>
      )}
    </>
  );
});

/** Кто вышел из группы, остаётся в переписке с именем, но без фото. */
const formerMember = ({ senderId, senderName }: ThreadMessage): User => ({
  id: senderId,
  username: '',
  displayName: senderName,
  avatarUrl: null,
  online: false,
  lastSeenAt: null,
});
