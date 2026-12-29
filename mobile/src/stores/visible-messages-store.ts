import { createStore } from './create-store';

/** clientId сообщений, которые сейчас на экране: только их кружки крутятся */
const store = createStore<ReadonlySet<string>>(new Set());

export const setVisibleMessages = store.set;

/** Снимают свой кружок: чужие под камерой только отнимают у неё силы */
const covered = createStore(false);

export const coverMessages = covered.set;

export const useMessageVisible = (clientId: string) => {
  const hidden = covered.useValue((value) => value);
  const visible = store.useValue((ids) => ids.has(clientId));
  return visible && !hidden;
};
