import type { Session } from '@chat/shared';
import { readJson, writeItem } from './storage';

const KEY = 'chat.session';

export interface StoredSession extends Session {
  serverUrl: string;
}

export const loadSession = () => readJson<StoredSession>(KEY);

export const saveSession = (session: StoredSession | null) =>
  writeItem(KEY, session && JSON.stringify(session));
