import type { FolderView } from '../services/folders.service.js';
import type { GroupUpdate } from '../services/groups.service.js';
import type { PublicUser } from '../services/users.service.js';
import type { MessageView } from '../utils/message-view.js';

/** Что сервер присылает клиентам. */
export interface ServerEvents {
  'message:new': (message: MessageView) => void;
  'message:deleted': (event: {
    conversationId: string;
    messageId: number;
  }) => void;
  'conversation:deleted': (event: { conversationId: string }) => void;
  'group:updated': (group: GroupUpdate) => void;
  'message:read': (event: {
    conversationId: string;
    userId: string;
    messageId: number;
  }) => void;
  typing: (event: {
    conversationId: string;
    userId: string;
    typing: boolean;
  }) => void;
  presence: (event: {
    userId: string;
    online: boolean;
    lastSeenAt: string | null;
  }) => void;
  'user:updated': (user: PublicUser) => void;
  folders: (folders: FolderView[]) => void;
}
