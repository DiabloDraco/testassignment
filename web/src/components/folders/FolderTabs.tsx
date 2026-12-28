import type { Folder } from '@chat/shared';
import { useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

interface Props {
  activeId: string | null;
  onChange: (id: string | null) => void;
}

/** Вкладки папок над списком. Пока папок нет, не занимают места. */
export function FolderTabs({ activeId, onChange }: Props) {
  const t = useT();
  const folders = useChatState((state) => state.folders);
  if (folders.length === 0) return null;

  return (
    <div className="folder-tabs" role="group" aria-label={t('Папки')}>
      <button aria-pressed={activeId === null} onClick={() => onChange(null)}>
        {t('Все')}
      </button>
      {folders.map((folder) => (
        <FolderTab
          key={folder.id}
          folder={folder}
          active={folder.id === activeId}
          onSelect={() => onChange(folder.id)}
        />
      ))}
    </div>
  );
}

interface TabProps {
  folder: Folder;
  active: boolean;
  onSelect: () => void;
}

function FolderTab({ folder, active, onSelect }: TabProps) {
  const t = useT();
  const unread = useChatState(
    (state) =>
      state.conversations?.filter(
        (c) => c.unreadCount > 0 && folder.conversationIds.includes(c.id),
      ).length ?? 0,
  );

  return (
    <button aria-pressed={active} onClick={onSelect}>
      {folder.name}
      {unread > 0 && (
        <span
          className="badge"
          aria-label={t('С непрочитанными: {count}', { count: unread })}
        >
          {unread}
        </span>
      )}
    </button>
  );
}
