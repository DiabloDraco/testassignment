import { type Message, type ThreadMessage, t } from '@chat/shared';
import { type MouseEvent, useCallback, useEffect, useState } from 'react';
import type { MenuItem } from '../components/ui/ContextMenu';
import {
  BookmarkIcon,
  CopyIcon,
  DownloadIcon,
  ForwardIcon,
  ReplyIcon,
  RetryIcon,
  TrashIcon,
} from '../components/ui/icons';
import { useChat } from '../stores/chat-store';
import { downloadAttachment } from '../utils/attachment-url';

const NOTICE_MS = 2_500;

interface OpenMenu {
  message: ThreadMessage;
  /** Если в сообщении что-то выделено, копируем только это */
  selection: string;
  x: number;
  y: number;
}

/** Окно, которое открывается из меню. */
interface OpenDialog {
  kind: 'forward' | 'delete';
  message: Message;
}

/** Меню по правой кнопке: что открыто, какие в нём действия и чем они кончились. */
export function useMessageMenu(
  canSave: boolean,
  onReply: (message: Message) => void,
) {
  const { client } = useChat();
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const open = useCallback((message: ThreadMessage, event: MouseEvent) => {
    // Фото на весь экран открыто поверх: там пусть работает меню браузера
    if ((event.target as Element).closest('dialog')) return;
    event.preventDefault();
    setMenu({
      message,
      selection: selectedIn(event.currentTarget),
      x: event.clientX,
      y: event.clientY,
    });
  }, []);

  const report = (action: Promise<unknown>, done: string) =>
    void action.then(
      () => setNotice(done),
      (error: Error) => setNotice(error.message),
    );

  const itemsOf = ({ message, selection }: OpenMenu): MenuItem[] => {
    const { attachment, text } = message;
    const items: MenuItem[] = [];
    if (message.id === null && message.status === 'failed') {
      items.push({
        label: t('Повторить отправку'),
        icon: <RetryIcon />,
        onSelect: () => client.retry(message),
      });
    }
    if (message.id !== null) {
      items.push({
        label: t('Ответить'),
        icon: <ReplyIcon />,
        onSelect: () => onReply(message),
      });
    }
    if (selection || text) {
      items.push({
        label: selection ? t('Копировать выделенное') : t('Копировать текст'),
        icon: <CopyIcon />,
        onSelect: () => report(copy(selection || text), t('Скопировано')),
      });
    }
    if (attachment && message.id !== null) {
      items.push({
        label: t('Скачать'),
        icon: <DownloadIcon />,
        onSelect: () => downloadAttachment(attachment),
      });
    }
    if (message.id === null) {
      if (message.status === 'failed') {
        items.push({
          label: t('Удалить'),
          icon: <TrashIcon />,
          danger: true,
          onSelect: () => client.cancel(message),
        });
      }
      return items;
    }
    items.push({
      label: t('Переслать'),
      icon: <ForwardIcon />,
      onSelect: () => setDialog({ kind: 'forward', message }),
    });
    if (canSave) {
      items.push({
        label: t('В «Избранное»'),
        icon: <BookmarkIcon />,
        onSelect: () =>
          report(
            client.forwardMessage(message.id),
            t('Сохранено в «Избранное»'),
          ),
      });
    }
    items.push({
      label: t('Удалить'),
      icon: <TrashIcon />,
      danger: true,
      onSelect: () => setDialog({ kind: 'delete', message }),
    });
    return items;
  };

  const items = menu ? itemsOf(menu) : [];
  return {
    open,
    notice,
    setNotice,
    dialog,
    closeDialog: () => setDialog(null),
    menu: menu && items.length > 0 ? { ...menu, items } : null,
    // Старое меню сообщает о закрытии с опозданием: новое оно закрыть не должно
    close: () => setMenu((current) => (current === menu ? null : current)),
  };
}

function selectedIn(bubble: Element): string {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return '';
  const inside =
    bubble.contains(selection.anchorNode) &&
    bubble.contains(selection.focusNode);
  return inside ? selection.toString().trim() : '';
}

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    // На http-страницах, кроме localhost, буфер обмена недоступен
    throw new Error(t('Браузер не дал скопировать текст'), { cause: error });
  }
}
