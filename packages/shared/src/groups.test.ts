import { afterEach, describe, expect, it } from 'vitest';
import {
  authorName,
  canDeleteForAll,
  conversationPreview,
  conversationStatus,
  isSameStack,
  sortMembers,
  typingText,
} from './groups';
import { setLanguage } from './i18n';
import type { Conversation, Message, User } from './types';

const user = (id: string, displayName: string, online = false): User => ({
  id,
  username: id,
  displayName,
  avatarUrl: null,
  online,
  lastSeenAt: null,
});

const ann = user('ann', 'Аня');
const bob = user('bob', 'Боб');

const message = (patch: Partial<Message> = {}): Message => ({
  id: 1,
  clientId: 'c1',
  conversationId: 'g',
  senderId: 'bob',
  senderName: 'Боб',
  text: 'привет',
  attachment: null,
  forwardedFrom: null,
  replyTo: null,
  event: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  ...patch,
});

const group = (lastMessage: Message | null = null): Conversation => ({
  id: 'g',
  saved: false,
  peer: user('g', 'Поход'),
  group: {
    ownerId: 'ann',
    members: [
      user('bob', 'Борис'),
      user('eve', 'Ева', true),
      user('ann', 'Аня', true),
    ],
  },
  lastMessage,
  unreadCount: 0,
  peerLastReadId: 0,
});

afterEach(() => setLanguage('ru'));

describe('группы', () => {
  it('в списке видно, чьё сообщение, а записи о группе идут без автора', () => {
    expect(conversationPreview(group(message()), ann)).toBe('Борис: привет');
    expect(conversationPreview(group(message()), bob)).toBe('Вы: привет');
    const event = { type: 'created', actor: 'Аня', title: 'Поход' } as const;
    const created = group(message({ event }));
    expect(conversationPreview(created, bob)).toBe(
      'Аня создал(а) группу «Поход»',
    );
    setLanguage('en');
    expect(conversationPreview(created, bob)).toBe(
      'Аня created the group “Поход”',
    );
  });

  it('кто вышел, остаётся под прежним именем', () => {
    const left = message({ senderId: 'kim', senderName: 'Ким' });
    expect(authorName(group(), left, ann)).toBe('Ким');
    expect(authorName(group(), message(), ann)).toBe('Борис');
  });

  it('чужое сообщение у всех удаляет только создатель', () => {
    expect(canDeleteForAll(group(), message(), 'ann')).toBe(true);
    expect(canDeleteForAll(group(), message(), 'bob')).toBe(true);
    expect(canDeleteForAll(group(), message(), 'eve')).toBe(false);
  });

  it('показывает, сколько людей в сети и кто печатает', () => {
    expect(conversationStatus(group())).toBe('участников: 3, в сети: 2');
    expect(typingText(group(), ['bob'])).toBe('Борис печатает…');
    expect(typingText(group(), ['bob', 'eve'])).toBe('печатают: 2');
    expect(sortMembers(group().group!).map(({ id }) => id)).toEqual([
      'ann',
      'eve',
      'bob',
    ]);
  });

  it('запись о группе разрывает стопку сообщений', () => {
    const event = { type: 'left', actor: 'Боб' } as const;
    expect(isSameStack(message(), message())).toBe(true);
    expect(isSameStack(message({ event }), message())).toBe(false);
    expect(isSameStack(undefined, message())).toBe(false);
  });
});
