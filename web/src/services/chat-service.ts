import { ChatClient, type Session, type User } from '@chat/shared';
import { API_URL } from './config';

export const createChatClient = (
  session: Session,
  onUnauthorized: () => void,
  onProfile: (me: User) => void,
): ChatClient =>
  new ChatClient({
    baseUrl: API_URL,
    token: session.token,
    userId: session.user.id,
    onUnauthorized,
    onProfile,
  });
