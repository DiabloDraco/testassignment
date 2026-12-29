import { describe, expect, it } from 'vitest';
import {
  applyLatestPage,
  mergeMessages,
  missingFromPage,
  type Thread,
} from './chat-client';
import type { Message, PendingMessage } from './types';

const message = (id: number): Message => ({
  id,
  clientId: `c${id}`,
  conversationId: 'dialog',
  senderId: 'ann',
  senderName: 'Аня',
  text: `text ${id}`,
  attachment: null,
  forwardedFrom: null,
  replyTo: null,
  event: null,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const pending = (clientId: string): PendingMessage => ({
  ...message(0),
  id: null,
  clientId,
  status: 'sending',
});

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => message(from + i));

const thread = (messages: Thread['messages'], hasMore = true): Thread => ({
  messages,
  hasMore,
  loadingOlder: false,
});

const ids = (value: Thread) => value.messages.map((m) => m.id);

describe('mergeMessages', () => {
  it('убирает дубли и сортирует по id', () => {
    const merged = mergeMessages(
      [message(3), message(1)],
      [message(2), message(3)],
    );
    expect(merged.map((m) => m.id)).toEqual([1, 2, 3]);
  });

  it('заменяет отправляемое сообщение подтверждённым', () => {
    const merged = mergeMessages(
      [message(1), pending('c2'), pending('x')],
      [message(2)],
    );
    expect(merged.map((m) => m.clientId)).toEqual(['c1', 'c2', 'x']);
    expect(merged[1]!.id).toBe(2);
  });
});

describe('applyLatestPage', () => {
  it('сохраняет долистанную историю, если дыры нет', () => {
    const next = applyLatestPage(thread(range(1, 10), false), {
      messages: range(8, 12),
      hasMore: true,
    });
    expect(ids(next)).toEqual(range(1, 12).map((m) => m.id));
    expect(next.hasMore).toBe(false);
  });

  it('отбрасывает старое, если между ним и новой страницей пропуск', () => {
    const next = applyLatestPage(
      thread([...range(1, 5), pending('x')], false),
      {
        messages: range(50, 52),
        hasMore: true,
      },
    );
    expect(ids(next)).toEqual([50, 51, 52, null]);
    expect(next.hasMore).toBe(true);
  });

  it('принимает первую загрузку', () => {
    const next = applyLatestPage(undefined, { messages: [], hasMore: false });
    expect(next).toEqual({ messages: [], hasMore: false, loadingOlder: false });
  });
});

describe('missingFromPage', () => {
  it('находит удалённое только там, где страница это показывает', () => {
    const before = [...range(1, 10), pending('x')];
    const page = { messages: [message(6), message(8), message(11)] };
    expect(missingFromPage(before, { ...page, hasMore: true })).toEqual([
      7, 9, 10,
    ]);
    expect(missingFromPage(before, { ...page, hasMore: false })).toEqual([
      1, 2, 3, 4, 5, 7, 9, 10,
    ]);
  });

  it('пустая история означает, что удалили всё', () => {
    const page = { messages: [], hasMore: false };
    expect(missingFromPage(range(1, 3), page)).toEqual([1, 2, 3]);
  });
});
