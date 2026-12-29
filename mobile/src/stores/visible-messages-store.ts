import { createStore } from './create-store';

/** clientId сообщений, которые сейчас на экране: только их кружки крутятся */
const store = createStore<ReadonlySet<string>>(new Set());

export const setVisibleMessages = store.set;

export const useMessageVisible = (clientId: string) =>
  store.useValue((visible) => visible.has(clientId));
