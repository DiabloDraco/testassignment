import { type Attachment, attachmentParts, t } from '@chat/shared';
import { useState } from 'react';
import { openAttachment, saveAttachment } from '@/services/downloads';
import { showNotice } from '@/stores/notice-store';
import { errorText } from '@/utils/error-text';

/** Кружок с переворотами сохраняется по частям. false, если передумали. */
async function saveParts(attachment: Attachment): Promise<boolean> {
  for (const part of attachmentParts(attachment)) {
    if (!(await saveAttachment(part))) return false;
  }
  return true;
}

/** Кладёт файл туда, куда укажет человек, и говорит, что вышло. */
export const download = (attachment: Attachment) =>
  void saveParts(attachment).then(
    (saved) => saved && showNotice(t('Файл сохранён')),
    (error: unknown) => showNotice(errorText(error)),
  );

/** Открытие файла по нажатию: пока он качается, busy. */
export function useOpenFile(attachment: Attachment) {
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    try {
      await openAttachment(attachment);
    } catch (error) {
      showNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return { busy, open };
}
