import { type Conversation, t } from '@chat/shared';
import { type MouseEvent, useState } from 'react';
import type { MenuItem } from '../components/ui/ContextMenu';
import {
  CheckIcon,
  FolderIcon,
  SignOutIcon,
  TrashIcon,
} from '../components/ui/icons';
import { useChat } from '../stores/chat-store';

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

/** Меню диалога в списке: открывается правой кнопкой. */
export function useConversationMenu() {
  const { client } = useChat();
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const open = (conversation: Conversation, event: MouseEvent) => {
    event.preventDefault();
    setMenu({ conversation, x: event.clientX, y: event.clientY });
  };

  const itemsOf = ({ conversation }: OpenMenu): MenuItem[] => {
    const items: MenuItem[] = [
      {
        label: t('Добавить в папку'),
        icon: <FolderIcon />,
        onSelect: () => setDialog({ kind: 'folders', conversation }),
      },
    ];
    if (conversation.unreadCount > 0) {
      items.push({
        label: t('Отметить прочитанным'),
        icon: <CheckIcon />,
        onSelect: () => client.markRead(conversation.id),
      });
    }
    // Из группы выходят, а удалить её у всех может создатель: это в её профиле
    if (conversation.group) {
      items.push({
        label: t('Выйти из группы'),
        icon: <SignOutIcon />,
        danger: true,
        onSelect: () => setDialog({ kind: 'leave', conversation }),
      });
      return items;
    }
    items.push({
      label: t('Удалить'),
      icon: <TrashIcon />,
      danger: true,
      onSelect: () => setDialog({ kind: 'delete', conversation }),
    });
    return items;
  };

  return {
    open,
    menu: menu && { ...menu, items: itemsOf(menu) },
    // Старое меню сообщает о закрытии с опозданием: новое оно закрыть не должно
    close: () => setMenu((current) => (current === menu ? null : current)),
    dialog,
    closeDialog: () => setDialog(null),
  };
}
