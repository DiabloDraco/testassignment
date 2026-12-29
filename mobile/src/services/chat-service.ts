import { ChatClient, type User } from '@chat/shared';
import type { StoredSession } from './session-storage';

export const createChatClient = (
  { serverUrl, token, user }: StoredSession,
  onUnauthorized: () => void,
  onProfile: (me: User) => void,
): ChatClient =>
  new ChatClient({
    baseUrl: serverUrl,
    token,
    userId: user.id,
    onUnauthorized,
    onProfile,
  });
