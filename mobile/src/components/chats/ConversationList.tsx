import type { Folder } from '@chat/shared';
import { FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConversationMenu } from '@/hooks/use-conversation-menu';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { FolderPicker } from '../folders/FolderPicker';
import { LeaveGroupDialog } from '../groups/LeaveGroupDialog';
import { ContextMenu } from '../ui/ContextMenu';
import { DeleteDialog } from '../ui/DeleteDialog';
import { EmptyState } from '../ui/EmptyState';
import { ConversationRow } from './ConversationRow';

/** Без папки показываем все диалоги. «Избранное» открывается отдельно. */
export function ConversationList({ folder }: { folder?: Folder }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { client } = useChat();
  const conversations = useChatState((state) => state.conversations);
  const error = useChatState((state) => state.error);
  const { menu, dialog, open, close, closeDialog } = useConversationMenu();

  if (!conversations) {
    return error ? (
      <EmptyState
        text={error}
        action={{
          title: t('Повторить'),
          onPress: () => void client.refresh(),
        }}
      />
    ) : (
      <EmptyState text={t('Загружаем диалоги…')} />
    );
  }

  const visible = conversations.filter(
    ({ id, saved }) =>
      !saved && (!folder || folder.conversationIds.includes(id)),
  );
  if (folder && visible.length === 0) {
    return (
      <EmptyState
        icon="folder"
        title={t('В папке пусто')}
        text={t(
          'Нажмите на диалог и удерживайте, затем выберите «Добавить в папку»',
        )}
      />
    );
  }

  return (
    <>
      <FlatList
        data={visible}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) => (
          <ConversationRow conversation={item} onMenu={open} />
        )}
        accessibilityLabel={t('Диалоги')}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
      />
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={close} />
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
