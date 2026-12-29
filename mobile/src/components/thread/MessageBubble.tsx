import {
  formatTime,
  nameColor,
  type PendingMessage,
  type ThreadMessage,
  type User,
} from '@chat/shared';
import { memo, useRef } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  View,
  type ViewInstance,
} from 'react-native';
import { useSettings, useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { menuPoint, type Point } from '@/utils/menu-point';
import { AttachmentContent } from '../attachments/AttachmentContent';
import { Avatar } from '../ui/Avatar';
import { Label } from '../ui/Label';
import { BubbleTail } from './BubbleTail';
import { MessageMenuProvider } from './message-menu-context';
import { Pill } from './Pill';
import { Quote } from './Quote';
import { Ticks } from './Ticks';

interface Props {
  message: ThreadMessage;
  mine: boolean;
  first: boolean;
  last: boolean;
  read: boolean;
  /** К этому сообщению только что перешли по цитате */
  highlighted: boolean;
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
  onMenu: (message: ThreadMessage, point: Point) => void;
}

/** memo: новое сообщение не перерисовывает всю ленту. */
export const MessageBubble = memo(function MessageBubble({
  message,
  mine,
  first,
  last,
  read,
  highlighted,
  quoteAuthor = '',
  showAuthor,
  member,
  onQuote,
  onRetry,
  onCancel,
  onMenu,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const { textSize } = useSettings();
  const failed = message.id === null && message.status === 'failed';
  const { attachment, forwardedFrom, replyTo, text } = message;

  const circle = attachment?.kind === 'circle';
  const visual = attachment?.kind === 'image' || attachment?.kind === 'video';
  const named = showAuthor && first && !circle;
  // Подпись, имя или цитата есть: фото лежит внутри обычного пузыря
  const framed = Boolean(text || named || forwardedFrom || replyTo);
  const bare = circle || (visual && !framed);
  // Под фото нет текста: время лежит прямо на снимке
  const overMedia = circle || (visual && !text);
  const metaColor = overMedia
    ? '#ffffff'
    : mine
      ? colors.mineMeta
      : colors.hint;
  // У кружка пузыря нет, поэтому подпись и цитата получают свой фон
  const circlePart = circle && [
    styles.circlePart,
    { backgroundColor: mine ? colors.mine : colors.theirs },
  ];
  // Фото над подписью повторяет верхние углы пузыря
  const mediaCorners = visual &&
    !named &&
    !forwardedFrom &&
    !replyTo && {
      overflow: 'hidden' as const,
      borderTopLeftRadius: mine || first ? 15 : 6,
      borderTopRightRadius: !mine || first ? 15 : 6,
    };
  const time = formatTime(message.createdAt);
  const ticks = mine && message.id !== null;
  const row = useRef<ViewInstance>(null);
  const openMenu = async (event: GestureResponderEvent) =>
    onMenu(message, await menuPoint(event, row.current));

  return (
    <Pressable
      ref={row}
      // Мимо пузыря, но рядом: меню то же. Вслух читаем только сам пузырь
      accessible={false}
      onPress={openMenu}
      onLongPress={openMenu}
      style={[
        styles.row,
        { alignItems: mine ? 'flex-end' : 'flex-start' },
        first && styles.rowFirst,
        showAuthor && styles.rowAuthor,
        highlighted && styles.highlighted,
      ]}
    >
      {showAuthor && last && (
        <View style={styles.avatar}>
          <Avatar user={member ?? formerMember(message)} size={34} />
        </View>
      )}
      <Pressable
        onPress={openMenu}
        onLongPress={openMenu}
        style={[
          styles.bubble,
          mine ? styles.mine : styles.theirs,
          !first && (mine ? styles.mineNext : styles.theirsNext),
          !last && (mine ? styles.mineOpen : styles.theirsOpen),
          last && !bare && (mine ? styles.mineLast : styles.theirsLast),
          visual && styles.visual,
          bare && styles.bare,
          circle && styles.circle,
          message.id === null && styles.pending,
        ]}
      >
        {named && (
          <Label
            size={14}
            weight="600"
            numberOfLines={1}
            color={nameColor(message.senderId)}
            style={[styles.part, visual && styles.visualPart]}
          >
            {member?.displayName ?? message.senderName}
          </Label>
        )}
        {forwardedFrom && (
          <Label
            size={14}
            weight="500"
            color={mine ? colors.mineMeta : colors.accent}
            style={[styles.part, visual && styles.visualPart, circlePart]}
          >
            {t('Переслано от: {name}', { name: forwardedFrom })}
          </Label>
        )}
        {replyTo && (
          <Pressable
            accessibilityRole="button"
            onPress={() => onQuote(replyTo.id)}
            onLongPress={openMenu}
            style={[
              styles.quote,
              visual && styles.visualPart,
              { backgroundColor: mine ? colors.mineSoft : colors.accentSoft },
              circlePart,
            ]}
          >
            <Quote
              quote={replyTo}
              author={quoteAuthor}
              color={mine ? colors.mineMeta : colors.accent}
            />
          </Pressable>
        )}
        {attachment && (
          <View style={mediaCorners}>
            <MessageMenuProvider value={openMenu}>
              <AttachmentContent
                message={message}
                mine={mine}
                onCancel={() => message.id === null && onCancel(message)}
              />
            </MessageMenuProvider>
          </View>
        )}
        {text !== '' && (
          <Label
            size={textSize}
            style={[
              { lineHeight: Math.round(textSize * 1.35) },
              visual && styles.caption,
            ]}
          >
            {text}
            {/* Невидимый хвост держит место под время в последней строке */}
            <Label size={12}>
              {` ${'\u00a0'.repeat(time.length * 2 + (ticks ? 6 : 1))}`}
            </Label>
          </Label>
        )}
        <View
          pointerEvents="none"
          style={[
            styles.meta,
            visual && framed && styles.metaVisual,
            overMedia && styles.metaBare,
            circle && styles.metaCircle,
          ]}
        >
          <Label size={12} color={metaColor}>
            {time}
          </Label>
          {ticks && <Ticks read={read} color={metaColor} />}
        </View>
        {last && !bare && (
          <BubbleTail mine={mine} color={mine ? colors.mine : colors.theirs} />
        )}
      </Pressable>
      {failed && (
        <View style={styles.retry}>
          <Pill onPress={() => onRetry(message)}>
            {t('Не отправлено. Повторить')}
          </Pill>
          <Pill onPress={() => onCancel(message)}>{t('Удалить')}</Pill>
        </View>
      )}
    </Pressable>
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

const useStyles = createStyles((colors) => ({
  row: { paddingTop: 2, paddingHorizontal: 14 },
  rowFirst: { paddingTop: 8 },
  // Слева место под фото автора
  rowAuthor: { paddingLeft: 54 },
  avatar: { position: 'absolute', left: 9, bottom: 0 },
  highlighted: { backgroundColor: '#3390ec40' },
  bubble: {
    maxWidth: '82%',
    paddingTop: 7,
    paddingBottom: 7,
    paddingHorizontal: 11,
    borderRadius: 15,
    boxShadow: '0 1px 2px #10232f26',
  },
  mine: { backgroundColor: colors.mine },
  theirs: { backgroundColor: colors.theirs },
  mineNext: { borderTopRightRadius: 6 },
  theirsNext: { borderTopLeftRadius: 6 },
  mineOpen: { borderBottomRightRadius: 6 },
  theirsOpen: { borderBottomLeftRadius: 6 },
  mineLast: { borderBottomRightRadius: 0 },
  theirsLast: { borderBottomLeftRadius: 0 },
  visual: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
  bare: {
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 0,
    overflow: 'hidden',
  },
  // Кружок лежит прямо на фоне переписки, без пузыря
  circle: {
    borderRadius: 0,
    backgroundColor: 'transparent',
    boxShadow: 'none',
  },
  circlePart: {
    maxWidth: 240,
    marginBottom: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  pending: { opacity: 0.7 },
  part: { marginBottom: 4 },
  visualPart: { marginHorizontal: 10, marginVertical: 7 },
  quote: {
    alignSelf: 'stretch',
    marginBottom: 5,
    paddingVertical: 4,
    paddingRight: 8,
    borderRadius: 6,
    overflow: 'hidden',
  },
  caption: { paddingHorizontal: 11, paddingTop: 6, paddingBottom: 7 },
  meta: {
    position: 'absolute',
    right: 9,
    bottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaVisual: { right: 9, bottom: 5 },
  metaBare: {
    right: 7,
    bottom: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#00000073',
  },
  metaCircle: { right: 0, bottom: 0 },
  retry: { flexDirection: 'row', gap: 6, marginTop: 4 },
}));
