import { logout, type User } from '@chat/shared';
import { Image } from 'expo-image';
import { setFileAccess } from '@/services/attachment-source';
import { saveServerUrl } from '@/services/server-url';
import {
  loadSession,
  saveSession,
  type StoredSession,
} from '@/services/session-storage';
import { forgetVideos } from '@/services/video-thumbnails';
import { createStore } from './create-store';

const store = createStore<StoredSession | null>(loadSession());
setFileAccess(store.get());

/** Запомнить вход. null означает выход. */
export function setSession(next: StoredSession | null): void {
  saveSession(next);
  if (next) saveServerUrl(next.serverUrl);
  setFileAccess(next);
  store.set(next);
}

/** Обновить своё имя и фото, не прерывая вход. */
export function updateProfile(user: User): void {
  const session = store.get();
  const current = session?.user;
  if (!session || current?.id !== user.id) return;
  if (
    current.displayName === user.displayName &&
    current.avatarUrl === user.avatarUrl
  )
    return;
  setSession({ ...session, user });
}

/** Вход уже закончился: сервер токен не принимает. */
export function dropSession(): void {
  setSession(null);
  // Чужие фото не должны достаться тому, кто войдёт следующим
  forgetVideos();
  void Image.clearMemoryCache();
  void Image.clearDiskCache();
}

/** Выход по кнопке. Экран меняем сразу, ответа сервера не ждём. */
export function signOut(): void {
  const session = store.get();
  if (session) logout(session.serverUrl, session.token).catch(() => undefined);
  dropSession();
}

export const useSession = () => store.useValue((session) => session);
