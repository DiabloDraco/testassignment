import { useState } from 'react';
import { errorText } from '@/utils/error-text';

/** Запрос по нажатию: пока идёт, busy, а если не вышел, текст ошибки. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, run };
}
