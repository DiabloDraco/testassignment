import { useState } from 'react';

/** Живут, пока приложение не закрыли */
const drafts = new Map<string, string>();

/** Недописанное сообщение: вернулись в диалог, а текст на месте. */
export function useDraft(key: string) {
  const [text, setText] = useState(() => drafts.get(key) ?? '');
  const change = (next: string) => {
    if (next) drafts.set(key, next);
    else drafts.delete(key);
    setText(next);
  };
  return [text, change] as const;
}
