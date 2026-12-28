import type { Quote } from '@chat/shared';
import { type DragEvent, useState } from 'react';
import {
  type PreparedFiles,
  prepareFiles,
} from '../services/attachment-drafts';
import { useChat } from '../stores/chat-store';

const hasFiles = (event: DragEvent) =>
  event.dataTransfer.types.includes('Files');

/** Выбор файлов для диалога: кнопкой, вставкой или перетаскиванием. */
export function useAttachments(conversationId: string) {
  const { client } = useChat();
  const [prepared, setPrepared] = useState<PreparedFiles | null>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: File[], asFiles: boolean) =>
    void prepareFiles(files, asFiles).then(setPrepared);

  return {
    prepared,
    dragging,
    pick,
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
    dropZone: {
      onDragOver: (event: DragEvent) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDragging(true);
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDragging(false);
      },
      onDrop: (event: DragEvent) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDragging(false);
        const files = [...event.dataTransfer.files];
        if (files.length) pick(files, false);
      },
    },
  };
}
