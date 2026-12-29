import {
  authorName,
  type Conversation,
  eventText,
  formatDay,
  isSameStack,
  memberOf,
  type Message,
  type PendingMessage,
  type Thread,
  type ThreadMessage,
} from '@chat/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, type ListViewToken } from 'react-native';
import { useMessageJump } from '@/hooks/use-message-jump';
import { useReading } from '@/hooks/use-reading';
import { useMessageMenu } from '@/hooks/use-message-menu';
import { useChat } from '@/stores/chat-store';
import { showNotice } from '@/stores/notice-store';
import { useT } from '@/stores/settings-store';
import { setVisibleMessages } from '@/stores/visible-messages-store';
import { sameDay } from '@/utils/same-day';
import { ContextMenu } from '../ui/ContextMenu';
import { DeleteDialog } from '../ui/DeleteDialog';
import { ForwardDialog } from './ForwardDialog';
import { MessageBubble } from './MessageBubble';
import { Pill } from './Pill';
import { ScrollDownButton } from './ScrollDownButton';

const VIEWABILITY = { itemVisiblePercentThreshold: 40 };
/** Читают старое: новое сообщение не должно сдвигать ленту */
const KEEP_POSITION = {
  minIndexForVisible: 0,
  autoscrollToTopThreshold: 120,
};
const SETTLE_MS = 50;
/** Ближе к низу последнее сообщение уже видно */
const BOTTOM_OFFSET = 60;
const NOTHING: ReadonlySet<string> = new Set();

interface Props {
  conversation: Conversation;
  thread: Thread;
  onReply: (message: Message) => void;
}

export function MessageList({ conversation, thread, onReply }: Props) {
  const t = useT();
  const { id, saved, group, peerLastReadId } = conversation;
  const { client, me } = useChat();
  const list = useRef<FlatList<ThreadMessage>>(null);
  // Список перевёрнут: так он сам держится внизу, пока сверху растёт история
  const messages = useMemo(
    () => thread.messages.toReversed(),
    [thread.messages],
  );
  const [atBottom, setAtBottom] = useState(true);
  useReading(id, atBottom);

  const newest = messages[0];
  const newestId = newest?.clientId;
  const newestIsMine = newest?.senderId === me.id;
  // Отправили своё, пока читали старое: показываем, что оно ушло
  useEffect(() => {
    if (!newestIsMine) return;
    // Сразу нельзя: KEEP_POSITION вернёт ленту на место, когда встанет новая строка
    const timer = setTimeout(
      () => list.current?.scrollToOffset({ offset: 0, animated: false }),
      SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [newestId, newestIsMine]);

  const { menu, dialog, open, close, closeDialog } = useMessageMenu(
    !saved,
    onReply,
  );
  const { jump, highlighted, onScrollToIndexFailed } = useMessageJump(
    id,
    list,
    messages,
    useCallback(() => showNotice(t('Сообщение не найдено')), [t]),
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

  const onScreen = useRef(NOTHING);
  const focused = useRef(false);
  const showOnScreen = useCallback((ids: ReadonlySet<string>) => {
    onScreen.current = ids;
    if (focused.current) setVisibleMessages(ids);
  }, []);
  const trackVisible = useCallback(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) =>
      showOnScreen(new Set(viewableItems.map(({ key }) => key))),
    [showOnScreen],
  );
  // Пока переписка короче экрана, список о новом сообщении не сообщает
  useEffect(() => {
    if (atBottom && newestId)
      showOnScreen(new Set([...onScreen.current, newestId]));
  }, [atBottom, newestId, showOnScreen]);
  // Поверх открыли профиль: кружкам под ним крутиться незачем
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      setVisibleMessages(onScreen.current);
      return () => {
        focused.current = false;
        setVisibleMessages(NOTHING);
      };
    }, []),
  );

  const extraData = useMemo(
    () => ({ peerLastReadId, highlighted, group }),
    [peerLastReadId, highlighted, group],
  );

  const renderItem = ({
    item,
    index,
  }: {
    item: ThreadMessage;
    index: number;
  }) => {
    const previous = messages[index + 1];
    const next = messages[index - 1];
    const newDay = !previous || !sameDay(previous, item);
    const mine = item.senderId === me.id;
    const { event, replyTo } = item;
    return (
      <View>
        {newDay && (
          <View style={styles.day}>
            <Pill>{formatDay(item.createdAt)}</Pill>
          </View>
        )}
        {event ? (
          <View style={styles.event}>
            <Pill>{eventText(event) ?? item.text}</Pill>
          </View>
        ) : (
          <MessageBubble
            message={item}
            mine={mine}
            first={!isSameStack(previous, item)}
            last={!next || !isSameStack(item, next)}
            read={item.id !== null && item.id <= peerLastReadId}
            highlighted={item.id !== null && item.id === highlighted}
            quoteAuthor={
              replyTo ? authorName(conversation, replyTo, me) : undefined
            }
            showAuthor={Boolean(group) && !mine}
            member={memberOf(conversation, item.senderId)}
            onQuote={jump}
            onRetry={retry}
            onCancel={cancel}
            onMenu={open}
          />
        )}
      </View>
    );
  };

  return (
    <>
      {messages.length === 0 ? (
        <View style={styles.empty}>
          <Pill>
            {saved
              ? t(
                  'Здесь можно хранить заметки, файлы и сообщения из других чатов',
                )
              : t('Здесь пока пусто. Напишите первое сообщение')}
          </Pill>
        </View>
      ) : (
        <FlatList
          ref={list}
          inverted
          data={messages}
          // Прочтение, подсветка и участники меняются без смены самих сообщений
          extraData={extraData}
          keyExtractor={({ clientId }) => clientId}
          renderItem={renderItem}
          initialNumToRender={20}
          onScroll={({ nativeEvent }) =>
            setAtBottom(nativeEvent.contentOffset.y < BOTTOM_OFFSET)
          }
          onEndReached={() => void client.loadOlder(id)}
          onEndReachedThreshold={0.5}
          onScrollToIndexFailed={onScrollToIndexFailed}
          maintainVisibleContentPosition={KEEP_POSITION}
          viewabilityConfig={VIEWABILITY}
          onViewableItemsChanged={trackVisible}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel={t('Переписка')}
          contentContainerStyle={styles.content}
        />
      )}
      {!atBottom && (
        <ScrollDownButton
          unread={conversation.unreadCount}
          onPress={() => list.current?.scrollToOffset({ offset: 0 })}
        />
      )}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={close} />
      )}
      {dialog?.kind === 'forward' && (
        <ForwardDialog
          message={dialog.message}
          onDone={(name) => {
            closeDialog();
            showNotice(t('Переслано: {name}', { name }));
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog
          title={t('Удалить сообщение?')}
          conversation={conversation}
          message={dialog.message}
          onDelete={(forEveryone) =>
            client.deleteMessage(dialog.message.id, forEveryone)
          }
          onClose={closeDialog}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: 8 },
  day: { paddingTop: 12, paddingBottom: 4 },
  event: { paddingTop: 8, paddingBottom: 2, paddingHorizontal: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
