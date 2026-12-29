import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// SecureStore есть только на устройстве; в браузере приложение запускают для отладки
const web = Platform.OS === 'web';

export function readItem(key: string): string | null {
  try {
    return web ? localStorage.getItem(key) : SecureStore.getItem(key);
  } catch {
    // Хранилище не прочиталось: начинаем с чистого листа
    return null;
  }
}

export function writeItem(key: string, value: string | null): void {
  if (web) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } else if (value === null) {
    SecureStore.deleteItemAsync(key).catch(console.warn);
  } else {
    SecureStore.setItem(key, value);
  }
}

export function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(readItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
