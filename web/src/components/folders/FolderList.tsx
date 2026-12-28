import type { Folder } from '@chat/shared';
import { useState } from 'react';
import { useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { countLabel } from '../../utils/count-label';
import { MenuButton } from '../settings/MenuButton';
import { Panel } from '../settings/Panel';
import { FolderIcon, PlusIcon } from '../ui/icons';
import { FolderEditor } from './FolderEditor';

export function FolderList({ onBack }: { onBack?: () => void }) {
  const t = useT();
  const folders = useChatState((state) => state.folders);
  const conversations = useChatState((state) => state.conversations);
  // Удалённый диалог остаётся в папке на случай, если переписка начнётся снова
  const countIn = ({ conversationIds }: Folder) =>
    conversations?.filter(
      ({ id, saved }) => !saved && conversationIds.includes(id),
    ).length ?? conversationIds.length;
  const [editing, setEditing] = useState<Folder | 'new' | null>(null);

  if (editing) {
    return (
      <FolderEditor
        folder={editing === 'new' ? undefined : editing}
        onBack={() => setEditing(null)}
      />
    );
  }

  return (
    <Panel title={t('Папки')} onBack={onBack}>
      <p className="panel-hint">
        {t(
          'Разложите диалоги по папкам, например «Работа» и «Семья». Папки появятся рядом со списком, видите их только вы.',
        )}
      </p>
      <div className="panel-group">
        <MenuButton
          icon={<PlusIcon />}
          label={t('Новая папка')}
          onClick={() => setEditing('new')}
        />
        {folders.map((folder) => (
          <MenuButton
            key={folder.id}
            icon={<FolderIcon />}
            label={folder.name}
            note={countLabel(countIn(folder))}
            onClick={() => setEditing(folder)}
          />
        ))}
      </div>
    </Panel>
  );
}
