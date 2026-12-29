import { createStore } from './create-store';

const NOTICE_MS = 2_500;

const store = createStore<string | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

/** Короткое сообщение внизу экрана: «Скопировано», «Файл сохранён». */
export function showNotice(text: string): void {
  clearTimeout(timer);
  store.set(text);
  timer = setTimeout(() => store.set(null), NOTICE_MS);
}

/** Сообщает, чем кончилось действие. */
export const report = (action: Promise<unknown>, done: string) =>
  void action.then(
    () => showNotice(done),
    (error: Error) => showNotice(error.message),
  );

export const useNotice = () => store.useValue((notice) => notice);
