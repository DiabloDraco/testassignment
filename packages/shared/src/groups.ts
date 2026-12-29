import { formatPresence, messagePreview } from './format';
import { t } from './i18n';
import type {
  Conversation,
  GroupEvent,
  Message,
  ThreadMessage,
  User,
} from './types';

/** Столько же разрешает сервер */
export const MAX_GROUP_MEMBERS = 200;
export const MAX_GROUP_NAME = 64;

/** Запись о группе словами. undefined, если сервер прислал незнакомую. */
export function eventText({
  type,
  actor: name,
  people = [],
  title = '',
}: GroupEvent): string | undefined {
  const names = people.join(', ');
  switch (type) {
    case 'created':
      return t('{name} создал(а) группу «{title}»', { name, title });
    case 'renamed':
      return t('{name} изменил(а) название группы на «{title}»', {
        name,
        title,
      });
    case 'photo':
      return t('{name} обновил(а) фото группы', { name });
    case 'photo-removed':
      return t('{name} удалил(а) фото группы', { name });
    case 'added':
      return t('{name} добавил(а): {names}', { name, names });
    case 'removed':
      return t('{name} исключил(а): {names}', { name, names });
    case 'left':
      return t('{name} покинул(а) группу', { name });
  }
}

export const memberOf = (
  { group }: Conversation,
  userId: string,
): User | undefined => group?.members.find(({ id }) => id === userId);

/** Имя автора. Кто вышел из группы, остаётся под прежним именем. */
export function authorName(
  conversation: Conversation,
  { senderId, senderName }: Pick<Message, 'senderId' | 'senderName'>,
  me: Pick<User, 'id' | 'displayName'>,
): string {
  if (senderId === me.id) return me.displayName;
  if (!conversation.group) return conversation.peer.displayName;
  return memberOf(conversation, senderId)?.displayName ?? senderName;
}

/** Можно ли удалить сообщение у всех. В группе чужое удаляет только создатель. */
export const canDeleteForAll = (
  { group }: Conversation,
  { senderId }: Pick<Message, 'senderId'>,
  myId: string,
): boolean => !group || senderId === myId || group.ownerId === myId;

/** Подряд идущие сообщения одного автора за один день срастаются в стопку. */
export const isSameStack = (
  a: ThreadMessage | undefined,
  b: ThreadMessage,
): boolean =>
  Boolean(a && !a.event && !b.event) &&
  a!.senderId === b.senderId &&
  new Date(a!.createdAt).toDateString() ===
    new Date(b.createdAt).toDateString();

/** Последнее сообщение одной строкой: в группе видно, чьё оно. */
export function conversationPreview(
  conversation: Conversation,
  me: Pick<User, 'id' | 'displayName'>,
): string {
  const { saved, group, lastMessage } = conversation;
  if (!lastMessage) return t('Сообщений пока нет');
  const text = messagePreview(lastMessage);
  if (lastMessage.event || saved) return text;
  if (lastMessage.senderId === me.id) return t('Вы: {text}', { text });
  return group ? `${authorName(conversation, lastMessage, me)}: ${text}` : text;
}

/** Кто печатает. В группе называем по имени. */
export function typingText(
  conversation: Conversation,
  userIds: string[],
): string {
  if (!conversation.group) return t('печатает…');
  if (userIds.length > 1)
    return t('печатают: {count}', { count: userIds.length });
  const name = memberOf(conversation, userIds[0]!)?.displayName;
  return name ? t('{name} печатает…', { name }) : t('печатает…');
}

export const membersText = ({ members }: { members: User[] }): string =>
  t('участников: {count}', { count: members.length });

/** Под названием диалога: был ли в сети собеседник или сколько людей в группе. */
export function conversationStatus({ peer, group }: Conversation): string {
  if (!group) return formatPresence(peer);
  const online = group.members.filter((member) => member.online).length;
  // Один в сети всегда есть: это сам человек
  if (online < 2) return membersText(group);
  return `${membersText(group)}, ${t('в сети: {count}', { count: online })}`;
}

/** Создатель первым, за ним те, кто в сети, остальные по порядку вступления. */
export const sortMembers = ({
  ownerId,
  members,
}: NonNullable<Conversation['group']>): User[] => {
  const rank = ({ id, online }: User) => (id === ownerId ? 0 : online ? 1 : 2);
  return [...members].sort((a, b) => rank(a) - rank(b));
};

// Читаются и на белом, и на тёмном пузыре. Порядок тот же, что у цветов аватара
const NAME_COLORS = [
  '#d9534c',
  '#d67722',
  '#8c6ae0',
  '#3f9f2f',
  '#1f9e94',
  '#368ad1',
  '#c2559f',
];

/** Цвет имени над сообщением: у одного человека он всегда одинаковый. */
export function nameColor(userId: string): string {
  const sum = [...userId].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return NAME_COLORS[sum % NAME_COLORS.length]!;
}
