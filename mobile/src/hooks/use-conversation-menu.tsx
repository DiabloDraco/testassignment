import { type Conversation, t } from '@chat/shared';
import { useCallback, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import type { MenuItem } from '@/components/ui/ContextMenu';
import { useChat } from '@/stores/chat-store';

interface OpenMenu {
  conversation: Conversation;
  x: number;
  y: number;
}

/** Окно, которое открывается из меню. */
interface OpenDialog {
  kind: 'folders' | 'delete' | 'leave';
  conversation: Conversation;
}

/** Меню диалога в списке: открывается долгим нажатием. */
export function useConversationMenu() {
  const { client } = useChat();
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const open = useCallback(
    (conversation: Conversation, { nativeEvent }: GestureResponderEvent) =>
      setMenu({ conversation, x: nativeEvent.pageX, y: nativeEvent.pageY }),
    [],
  );

  const itemsOf = ({ conversation }: OpenMenu): MenuItem[] => {
    const items: MenuItem[] = [
      {
        label: t('Добавить в папку'),
        icon: 'folder',
        onSelect: () => setDialog({ kind: 'folders', conversation }),
      },
    ];
    if (conversation.unreadCount > 0) {
      items.push({
        label: t('Отметить прочитанным'),
        icon: 'check',
        onSelect: () => client.markRead(conversation.id),
      });
    }
    // Из группы выходят, а удалить её у всех может создатель: это в её профиле
    if (conversation.group) {
      items.push({
        label: t('Выйти из группы'),
        icon: 'signOut',
        danger: true,
        onSelect: () => setDialog({ kind: 'leave', conversation }),
      });
      return items;
    }
    items.push({
      label: t('Удалить'),
      icon: 'trash',
      danger: true,
      onSelect: () => setDialog({ kind: 'delete', conversation }),
    });
    return items;
  };

  return {
    open,
    menu: menu && { ...menu, items: itemsOf(menu) },
    close: () => setMenu(null),
    dialog,
    closeDialog: () => setDialog(null),
  };
}
