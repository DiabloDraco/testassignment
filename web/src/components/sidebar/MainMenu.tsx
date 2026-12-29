import { useRef } from 'react';
import { useOpenSaved } from '../../hooks/use-open-saved';
import { useChat } from '../../stores/chat-store';
import { signOut } from '../../stores/session-store';
import {
  changeSettings,
  useDarkTheme,
  useT,
} from '../../stores/settings-store';
import { MenuButton } from '../settings/MenuButton';
import type { SettingsSection } from '../settings/Settings';
import { Avatar } from '../ui/Avatar';
import {
  BookmarkIcon,
  FolderIcon,
  MenuIcon,
  MoonIcon,
  PencilIcon,
  PeopleIcon,
  SettingsIcon,
  SignOutIcon,
} from '../ui/icons';

interface Props {
  onOpen: (section: SettingsSection) => void;
  onNewGroup: () => void;
}

/** На узком экране вместо полосы с иконками: кнопка и панель, которая выезжает слева. */
export function MainMenu({ onOpen, onNewGroup }: Props) {
  const t = useT();
  const { me } = useChat();
  const saved = useOpenSaved();
  const dark = useDarkTheme();
  // Родной dialog сам держит фокус внутри и закрывается по Esc
  const drawer = useRef<HTMLDialogElement>(null);

  const open = (section: SettingsSection) => {
    drawer.current?.close();
    onOpen(section);
  };

  const openSaved = async () => {
    if (await saved.open()) drawer.current?.close();
  };

  return (
    <>
      <button
        className="icon-button menu-toggle"
        aria-label={t('Меню')}
        aria-haspopup="dialog"
        onClick={() => drawer.current?.showModal()}
      >
        <MenuIcon />
      </button>
      <dialog
        ref={drawer}
        className="drawer"
        aria-label={t('Меню')}
        onClick={(event) => {
          // Нажатие на затемнение приходит самому dialog, а не содержимому
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="drawer-body">
          <button className="drawer-profile" onClick={() => open('profile')}>
            <Avatar user={{ ...me, online: false }} />
            <strong>{me.displayName}</strong>
            <span>@{me.username}</span>
          </button>
          <nav>
            <MenuButton
              icon={<BookmarkIcon />}
              label={t('Избранное')}
              disabled={saved.busy}
              onClick={() => void openSaved()}
            />
            <MenuButton
              icon={<PeopleIcon />}
              label={t('Новая группа')}
              onClick={() => {
                drawer.current?.close();
                onNewGroup();
              }}
            />
            <MenuButton
              icon={<PencilIcon />}
              label={t('Мой профиль')}
              onClick={() => open('profile')}
            />
            <MenuButton
              icon={<FolderIcon />}
              label={t('Папки с диалогами')}
              onClick={() => open('folders')}
            />
            <MenuButton
              icon={<SettingsIcon />}
              label={t('Настройки')}
              onClick={() => open('menu')}
            />
            <label className="menu-button">
              <MoonIcon />
              <span>{t('Ночной режим')}</span>
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={dark}
                onChange={() =>
                  changeSettings({ theme: dark ? 'light' : 'dark' })
                }
              />
            </label>
            {saved.error && (
              <p className="form-error" role="alert">
                {saved.error}
              </p>
            )}
          </nav>
          <MenuButton
            icon={<SignOutIcon />}
            label={t('Выйти')}
            danger
            onClick={signOut}
          />
        </div>
      </dialog>
    </>
  );
}
