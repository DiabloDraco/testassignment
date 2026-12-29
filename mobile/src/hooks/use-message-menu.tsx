import { type Message, type ThreadMessage, t } from '@chat/shared';
import * as Clipboard from 'expo-clipboard';
import { useCallback, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import type { MenuItem } from '@/components/ui/ContextMenu';
import { useChat } from '@/stores/chat-store';
import { report } from '@/stores/notice-store';
import { download } from './use-download';

interface OpenMenu {
  message: ThreadMessage;
  x: number;
  y: number;
}

/** Окно, которое открывается из меню. */
interface OpenDialog {
  kind: 'forward' | 'delete';
  message: Message;
}

/** Меню сообщения: что открыто и какие в нём действия. */
export function useMessageMenu(
  canSave: boolean,
  onReply: (message: Message) => void,
) {
  const { client } = useChat();
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const open = useCallback(
    (message: ThreadMessage, { nativeEvent }: GestureResponderEvent) =>
      setMenu({ message, x: nativeEvent.pageX, y: nativeEvent.pageY }),
    [],
  );

  const itemsOf = ({ message }: OpenMenu): MenuItem[] => {
    const { attachment, text } = message;
    const items: MenuItem[] = [];
    if (message.id === null && message.status === 'failed') {
      items.push({
        label: t('Повторить отправку'),
        icon: 'retry',
        onSelect: () => client.retry(message),
      });
    }
    if (message.id !== null) {
      items.push({
        label: t('Ответить'),
        icon: 'reply',
        onSelect: () => onReply(message),
      });
    }
    if (text) {
      items.push({
        label: t('Копировать текст'),
        icon: 'copy',
        onSelect: () =>
          report(Clipboard.setStringAsync(text), t('Скопировано')),
      });
    }
    if (attachment && message.id !== null) {
      items.push({
        label: t('Скачать'),
        icon: 'download',
        onSelect: () => download(attachment),
      });
    }
    if (message.id === null) {
      if (message.status === 'failed') {
        items.push({
          label: t('Удалить'),
          icon: 'trash',
          danger: true,
          onSelect: () => client.cancel(message),
        });
      }
      return items;
    }
    items.push({
      label: t('Переслать'),
      icon: 'forward',
      onSelect: () => setDialog({ kind: 'forward', message }),
    });
    if (canSave) {
      items.push({
        label: t('В «Избранное»'),
        icon: 'bookmark',
        onSelect: () =>
          report(
            client.forwardMessage(message.id),
            t('Сохранено в «Избранное»'),
          ),
      });
    }
    items.push({
      label: t('Удалить'),
      icon: 'trash',
      danger: true,
      onSelect: () => setDialog({ kind: 'delete', message }),
    });
    return items;
  };

  const items = menu ? itemsOf(menu) : [];
  return {
    open,
    dialog,
    closeDialog: () => setDialog(null),
    menu: menu && items.length > 0 ? { ...menu, items } : null,
    close: () => setMenu(null),
  };
}
