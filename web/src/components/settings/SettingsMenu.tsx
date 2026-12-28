import { LANGUAGES } from '@chat/shared';
import { useChat, useChatState } from '../../stores/chat-store';
import { signOut } from '../../stores/session-store';
import { useSettings, useT } from '../../stores/settings-store';
import { Avatar } from '../ui/Avatar';
import {
  BrushIcon,
  FolderIcon,
  GlobeIcon,
  PencilIcon,
  SignOutIcon,
} from '../ui/icons';
import { MenuButton } from './MenuButton';
import { Panel } from './Panel';
import type { SettingsSection } from './Settings';

interface Props {
  onOpen: (section: SettingsSection) => void;
}

export function SettingsMenu({ onOpen }: Props) {
  const t = useT();
  const { me } = useChat();
  const { language } = useSettings();
  const folderCount = useChatState((state) => state.folders.length);

  return (
    <Panel title={t('Настройки')}>
      <div className="profile-card">
        <Avatar user={{ ...me, online: false }} />
        <strong>{me.displayName}</strong>
        <span>@{me.username}</span>
      </div>
      <div className="panel-group">
        <MenuButton
          icon={<PencilIcon />}
          label={t('Имя и фото')}
          onClick={() => onOpen('profile')}
        />
        <MenuButton
          icon={<BrushIcon />}
          label={t('Оформление')}
          onClick={() => onOpen('appearance')}
        />
        <MenuButton
          icon={<FolderIcon />}
          label={t('Папки с диалогами')}
          note={folderCount ? String(folderCount) : undefined}
          onClick={() => onOpen('folders')}
        />
        <MenuButton
          icon={<GlobeIcon />}
          label={t('Язык')}
          note={LANGUAGES.find(([id]) => id === language)?.[1]}
          onClick={() => onOpen('language')}
        />
      </div>
      <div className="panel-group">
        <MenuButton
          icon={<SignOutIcon />}
          label={t('Выйти')}
          danger
          onClick={signOut}
        />
      </div>
    </Panel>
  );
}
