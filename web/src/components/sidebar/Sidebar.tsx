import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useChatState } from '../../stores/chat-store';
import { FolderTabs } from '../folders/FolderTabs';
import { CreateGroup } from '../groups/CreateGroup';
import { Settings, type SettingsSection } from '../settings/Settings';
import { ConnectionNotice } from './ConnectionNotice';
import { ConversationList } from './ConversationList';
import { MainMenu } from './MainMenu';
import { NavRail } from './NavRail';
import { PeopleList } from './PeopleList';
import { SearchField } from './SearchField';

export function Sidebar({ activeId }: { activeId?: string }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [settings, setSettings] = useState<SettingsSection | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const noDialogs = useChatState((state) =>
    state.conversations?.every(({ saved }) => saved),
  );
  // Папку могли удалить, пока она открыта: тогда показываем все диалоги
  const folder = useChatState((state) =>
    state.folders.find((item) => item.id === folderId),
  );
  const savedOpen = useChatState((state) =>
    Boolean(state.conversations?.find((c) => c.id === activeId)?.saved),
  );
  // Без диалогов список пуст, поэтому сразу показываем, кому можно написать
  const showPeople = query.trim() !== '' || noDialogs;

  const openFolder = (id: string | null) => {
    // «Избранное» отдельный раздел: выбрали другой, значит, из него вышли
    if (savedOpen) void navigate('/');
    setFolderId(id);
    setQuery('');
  };

  return (
    <>
      <NavRail
        savedOpen={savedOpen}
        folderId={folder?.id ?? null}
        onFolder={openFolder}
        onSettings={setSettings}
        onNewGroup={() => setCreatingGroup(true)}
      />
      <aside className="sidebar">
        <header className="sidebar-head">
          <MainMenu
            onOpen={setSettings}
            onNewGroup={() => setCreatingGroup(true)}
          />
          <SearchField value={query} onChange={setQuery} />
        </header>
        <ConnectionNotice />
        {showPeople ? (
          <PeopleList query={query.trim()} onPicked={() => setQuery('')} />
        ) : (
          <>
            <FolderTabs activeId={folder?.id ?? null} onChange={setFolderId} />
            <ConversationList activeId={activeId} folder={folder} />
          </>
        )}
        {creatingGroup && (
          <CreateGroup onClose={() => setCreatingGroup(false)} />
        )}
        {settings && (
          <Settings initial={settings} onClose={() => setSettings(null)} />
        )}
      </aside>
    </>
  );
}
