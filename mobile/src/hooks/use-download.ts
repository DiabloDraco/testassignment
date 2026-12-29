import { type Attachment, t } from '@chat/shared';
import { useState } from 'react';
import { openAttachment, saveAttachment } from '@/services/downloads';
import { showNotice } from '@/stores/notice-store';

/** Кладёт файл туда, куда укажет человек, и говорит, что вышло. */
export const download = (attachment: Attachment) =>
  void saveAttachment(attachment).then(
    (saved) => saved && showNotice(t('Файл сохранён')),
    (error: Error) => showNotice(error.message),
  );

/** Открытие файла по нажатию: пока он качается, busy. */
export function useOpenFile(attachment: Attachment) {
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    try {
      await openAttachment(attachment);
    } catch (error) {
      showNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return { busy, open };
}
