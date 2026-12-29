import { useSyncExternalStore } from 'react';

/** Маленький стор вне React: его читают и компоненты, и сервисы. */
export function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    get: () => state,
    set: (next: T) => {
      state = next;
      listeners.forEach((listener) => listener());
    },
    /** Новый объект при каждом вызове selector возвращать нельзя */
    useValue: <S>(selector: (state: T) => S): S =>
      useSyncExternalStore(subscribe, () => selector(state)),
  };
}
