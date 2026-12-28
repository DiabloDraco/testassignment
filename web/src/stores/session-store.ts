import { logout, type Session, type User } from '@chat/shared';
import { useSyncExternalStore } from 'react';
import { API_URL } from '../services/config';
import { loadSession, saveSession } from '../services/session-storage';

let session: Session | null = loadSession();
const listeners = new Set<() => void>();

const getSession = () => session;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Запомнить вход. null означает выход. */
export function setSession(next: Session | null): void {
  saveSession(next);
  session = next;
  listeners.forEach((listener) => listener());
}

/** Обновить своё имя и фото, не прерывая вход. */
export function updateProfile(user: User): void {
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
export const dropSession = () => setSession(null);

/** Выход по кнопке. Экран меняем сразу, ответа сервера не ждём. */
export function signOut(): void {
  if (session) logout(API_URL, session.token).catch(() => undefined);
  dropSession();
}

export const useSession = () => useSyncExternalStore(subscribe, getSession);
