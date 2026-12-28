import {
  type Conversation,
  formatDay,
  type Message,
  type PendingMessage,
  type Thread,
} from '@chat/shared';
import { Fragment, useCallback } from 'react';
import { useMessageJump } from '../../hooks/use-message-jump';
import { useMessageMenu } from '../../hooks/use-message-menu';
import { useMessageScroll } from '../../hooks/use-message-scroll';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { sameDay } from '../../utils/same-day';
import { ContextMenu } from '../ui/ContextMenu';
import { DeleteDialog } from '../ui/DeleteDialog';
import { ForwardDialog } from './ForwardDialog';
import { MessageBubble } from './MessageBubble';

interface Props {
  conversation: Conversation;
  thread: Thread;
  onReply: (message: Message) => void;
}

export function MessageList({ conversation, thread, onReply }: Props) {
  const t = useT();
  const { id, saved, peerLastReadId } = conversation;
  const { client, me } = useChat();
  const { scroller, top } = useMessageScroll(id, thread);
  const { messages } = thread;
  const { menu, dialog, notice, open, close, closeDialog, setNotice } =
    useMessageMenu(!saved, onReply);
  const jump = useMessageJump(
    id,
    scroller,
    useCallback(() => setNotice(t('Сообщение не найдено')), [setNotice, t]),
  );
  // Постоянная ссылка, чтобы memo в MessageBubble не срабатывал впустую
  const retry = useCallback(
    (message: PendingMessage) => client.retry(message),
    [client],
  );
  const cancel = useCallback(
    (message: PendingMessage) => client.cancel(message),
    [client],
  );

  return (
    <>
      {/* Контейнер развёрнут через column-reverse: браузер сам держит ленту
 внизу и не дёргает её, когда сверху подгружается история */}
      <div
        className="scroller"
        ref={scroller}
        tabIndex={0}
        aria-label={t('Переписка')}
      >
        <div className="messages" role="log">
          <div ref={top} />
          {messages.length === 0 && (
            <p className="empty">
              {saved
                ? t(
                    'Здесь можно хранить заметки, файлы и сообщения из других чатов',
                  )
                : t('Здесь пока пусто. Напишите первое сообщение')}
            </p>
          )}
          {messages.map((message, index) => {
            const previous = messages[index - 1];
            const next = messages[index + 1];
            const newDay = !previous || !sameDay(previous, message);
            return (
              <Fragment key={message.clientId}>
                {newDay && (
                  <p className="day">{formatDay(message.createdAt)}</p>
                )}
                <MessageBubble
                  message={message}
                  mine={message.senderId === me.id}
                  first={newDay || previous.senderId !== message.senderId}
                  last={
                    !next ||
                    next.senderId !== message.senderId ||
                    !sameDay(message, next)
                  }
                  read={message.id !== null && message.id <= peerLastReadId}
                  canSave={!saved}
                  peerName={conversation.peer.displayName}
                  onQuote={jump}
                  onRetry={retry}
                  onCancel={cancel}
                  onMenu={open}
                />
              </Fragment>
            );
          })}
        </div>
      </div>
      {menu && (
        <ContextMenu
          key={`${menu.message.clientId}:${menu.x}:${menu.y}`}
          x={menu.x}
          y={menu.y}
          items={menu.items}
          onClose={close}
        />
      )}
      {dialog?.kind === 'forward' && (
        <ForwardDialog
          message={dialog.message}
          onDone={(name) => {
            closeDialog();
            setNotice(t('Переслано: {name}', { name }));
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog
          title={t('Удалить сообщение?')}
          conversation={conversation}
          onDelete={(forEveryone) =>
            client.deleteMessage(dialog.message.id, forEveryone)
          }
          onClose={closeDialog}
        />
      )}
      {notice && (
        <p className="thread-notice" role="status">
          {notice}
        </p>
      )}
    </>
  );
}
