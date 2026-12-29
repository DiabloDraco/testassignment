import { readItem, writeItem } from './storage';

const KEY = 'chat.server';

/**
 * Адрес, пока человек не ввёл свой. Для своего сервера его меняют на экране
 * входа или задают в EXPO_PUBLIC_API_URL при запуске и сборке.
 */
const DEFAULT_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://chat.thatnerdguy.uz';

/** Куда входили в прошлый раз, а если ещё не входили, адрес по умолчанию. */
export const loadServerUrl = () => readItem(KEY) ?? DEFAULT_URL;

export const saveServerUrl = (url: string) => writeItem(KEY, url);

/** «192.168.0.5:3000/» → «http://192.168.0.5:3000» */
export function normalizeServerUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}
