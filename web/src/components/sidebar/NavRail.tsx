import type { ReactNode } from 'react';
import { useOpenSaved } from '../../hooks/use-open-saved';
import { useChat, useChatState } from '../../stores/chat-store';
import {
  changeSettings,
  useDarkTheme,
  useT,
} from '../../stores/settings-store';
import type { SettingsSection } from '../settings/Settings';
import { Avatar } from '../ui/Avatar';
import {
  BookmarkIcon,
  ChatsIcon,
  FolderIcon,
  MoonIcon,
  PencilIcon,
  PeopleIcon,
  SettingsIcon,
  SunIcon,
} from '../ui/icons';

interface Props {
  /** Открыто «Избранное»: тогда подсвечено только оно */
  savedOpen: boolean;
  /** null: показаны все диалоги */
  folderId: string | null;
  onFolder: (id: string | null) => void;
  onSettings: (section: SettingsSection) => void;
  onNewGroup: () => void;
}

/** Полоса слева, которая видна всегда: профиль, папки, «Избранное», настройки. */
export function NavRail({
  savedOpen,
  folderId,
  onFolder,
  onSettings,
  onNewGroup,
}: Props) {
  const t = useT();
  const { me } = useChat();
  const dark = useDarkTheme();
  const saved = useOpenSaved();
  const folders = useChatState((state) => state.folders);

  return (
    <nav className="rail" aria-label={t('Разделы')}>
      <button
        type="button"
        className="rail-profile"
        aria-label={t('Мой профиль')}
        title={me.displayName}
        onClick={() => onSettings('profile')}
      >
        <Avatar user={{ ...me, online: false }} />
      </button>
      <div className="rail-main">
        <RailButton
          icon={<BookmarkIcon />}
          label={t('Избранное')}
          title={saved.error ?? undefined}
          active={savedOpen}
          disabled={saved.busy}
          onClick={() => void saved.open()}
        />
        <RailFolder
          icon={<ChatsIcon />}
          label={t('Все чаты')}
          active={!savedOpen && folderId === null}
          onClick={() => onFolder(null)}
        />
        {folders.map(({ id, name, conversationIds }) => (
          <RailFolder
            key={id}
            icon={<FolderIcon />}
            label={name}
            active={!savedOpen && id === folderId}
            conversationIds={conversationIds}
            onClick={() => onFolder(id)}
          />
        ))}
        <RailButton
          icon={<PencilIcon />}
          label={t('Папки')}
          title={t('Папки с диалогами')}
          onClick={() => onSettings('folders')}
        />
        <RailButton
          icon={<PeopleIcon />}
          label={t('Группа')}
          title={t('Новая группа')}
          onClick={onNewGroup}
        />
      </div>
      <RailButton
        icon={dark ? <SunIcon /> : <MoonIcon />}
        label={dark ? t('День') : t('Ночь')}
        title={dark ? t('Дневной режим') : t('Ночной режим')}
        onClick={() => changeSettings({ theme: dark ? 'light' : 'dark' })}
      />
      <RailButton
        icon={<SettingsIcon />}
        label={t('Настройки')}
        onClick={() => onSettings('menu')}
      />
    </nav>
  );
}

interface ButtonProps {
  icon: ReactNode;
  label: string;
  title?: string;
  /** Не указано: кнопка ничего не выбирает, а только открывает */
  active?: boolean;
  disabled?: boolean;
  unread?: number;
  onClick: () => void;
}

function RailButton({
  icon,
  label,
  title = label,
  active,
  disabled,
  unread = 0,
  onClick,
}: ButtonProps) {
  const t = useT();
  return (
    <button
      type="button"
      className="rail-button"
      aria-pressed={active}
      title={title}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
      {unread > 0 && (
        <b
          className="badge"
          aria-label={t('С непрочитанными: {count}', { count: unread })}
        >
          {unread > 99 ? '99+' : unread}
        </b>
      )}
    </button>
  );
}

interface FolderProps extends Omit<ButtonProps, 'unread'> {
  /** Не указано: считаем по всем диалогам */
  conversationIds?: string[];
}

function RailFolder({ conversationIds, ...button }: FolderProps) {
  const unread = useChatState(
    (state) =>
      state.conversations?.filter(
        (c) =>
          c.unreadCount > 0 &&
          (!conversationIds || conversationIds.includes(c.id)),
      ).length ?? 0,
  );
  return <RailButton {...button} unread={unread} />;
}
