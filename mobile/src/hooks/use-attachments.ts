import type { Quote } from '@chat/shared';
import { useState } from 'react';
import {
  pickFiles,
  pickMedia,
  type PreparedFiles,
} from '@/services/attachment-drafts';
import { useChat } from '@/stores/chat-store';
import { showNotice } from '@/stores/notice-store';
import { errorText } from '@/utils/error-text';

/** Выбор файлов для диалога: сначала показываем их, отправляем по кнопке. */
export function useAttachments(conversationId: string) {
  const { client } = useChat();
  const [prepared, setPrepared] = useState<PreparedFiles | null>(null);

  const pick = (choose: () => Promise<PreparedFiles | null>) =>
    void choose().then(setPrepared, (error: unknown) =>
      showNotice(errorText(error)),
    );

  return {
    prepared,
    pickMedia: () => pick(pickMedia),
    pickFiles: () => pick(pickFiles),
    cancel: () => {
      prepared?.drafts.forEach((draft) => draft.release());
      setPrepared(null);
    },
    send: (caption: string, replyTo?: Quote) => {
      if (!prepared) return;
      void client.sendAttachments(
        conversationId,
        prepared.drafts,
        caption,
        replyTo,
      );
      setPrepared(null);
    },
  };
}
