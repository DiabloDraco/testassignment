import type { Folder } from '@chat/shared';
import { useConversationMenu } from '../../hooks/use-conversation-menu';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { FolderPicker } from '../folders/FolderPicker';
import { LeaveGroupDialog } from '../groups/LeaveGroupDialog';
import { ContextMenu } from '../ui/ContextMenu';
import { DeleteDialog } from '../ui/DeleteDialog';
import { FolderIcon } from '../ui/icons';
import { ConversationRow } from './ConversationRow';
import { SidebarEmpty } from './SidebarEmpty';

interface Props {
  activeId?: string;
  /** Нет папки: показываем все диалоги */
  folder?: Folder;
}

export function ConversationList({ activeId, folder }: Props) {
  const t = useT();
  const { client } = useChat();
  const conversations = useChatState((state) => state.conversations);
  const error = useChatState((state) => state.error);
  const { menu, dialog, open, close, closeDialog } = useConversationMenu();

  if (conversations) {
    // «Избранное» открывается из полосы слева или из меню
    const visible = conversations.filter(
      ({ id, saved }) =>
        !saved && (!folder || folder.conversationIds.includes(id)),
    );
    if (folder && visible.length === 0) {
      return (
        <SidebarEmpty
          icon={<FolderIcon />}
          title={t('В папке пусто')}
          text={t(
            'Нажмите на диалог правой кнопкой и выберите «Добавить в папку»',
          )}
        />
      );
    }
    return (
      <>
        <nav className="rows" aria-label={t('Диалоги')}>
          {visible.map((conversation) => (
            <ConversationRow
              key={conversation.id}
              conversation={conversation}
              active={conversation.id === activeId}
              onMenu={open}
            />
          ))}
        </nav>
        {menu && (
          <ContextMenu
            key={`${menu.conversation.id}:${menu.x}:${menu.y}`}
            x={menu.x}
            y={menu.y}
            items={menu.items}
            onClose={close}
          />
        )}
        {dialog?.kind === 'folders' && (
          <FolderPicker
            conversation={dialog.conversation}
            onClose={closeDialog}
          />
        )}
        {dialog?.kind === 'leave' && (
          <LeaveGroupDialog
            conversation={dialog.conversation}
            onClose={closeDialog}
          />
        )}
        {dialog?.kind === 'delete' && (
          <DeleteDialog
            title={t('Удалить чат?')}
            note={t('Вся переписка исчезнет, вернуть её будет нельзя.')}
            conversation={dialog.conversation}
            onDelete={(forEveryone) =>
              client.deleteConversation(dialog.conversation.id, forEveryone)
            }
            onClose={closeDialog}
          />
        )}
      </>
    );
  }
  if (error) {
    return (
      <div className="hint">
        <p>{error}</p>
        <button className="link" onClick={() => void client.refresh()}>
          {t('Повторить')}
        </button>
      </div>
    );
  }
  return <p className="hint">{t('Загружаем диалоги…')}</p>;
}
