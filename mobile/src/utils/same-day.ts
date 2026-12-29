import type { ThreadMessage } from '@chat/shared';

export const sameDay = (a: ThreadMessage, b: ThreadMessage) =>
  new Date(a.createdAt).toDateString() === new Date(b.createdAt).toDateString();
