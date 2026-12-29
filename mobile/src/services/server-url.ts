import Constants from 'expo-constants';
import { readItem, writeItem } from './storage';

const KEY = 'chat.server';

/**
 * Адрес сервера, пока человек не ввёл свой. В разработке телефон уже знает
 * адрес компьютера, с которого загрузил приложение, и сервер запущен там же
 * на порту 3000.
 */
function defaultServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  // 10.0.2.2: так эмулятор Android видит localhost компьютера
  return `http://${host ?? '10.0.2.2'}:3000`;
}

/** Куда входили в прошлый раз, а если ещё не входили, адрес по умолчанию. */
export const loadServerUrl = () => readItem(KEY) ?? defaultServerUrl();

export const saveServerUrl = (url: string) => writeItem(KEY, url);

/** «192.168.0.5:3000/» → «http://192.168.0.5:3000» */
export function normalizeServerUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}
