import { type FormEvent, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { cropAvatar } from '../../utils/crop-avatar';
import { Avatar } from '../ui/Avatar';
import { CameraIcon, TrashIcon } from '../ui/icons';
import { TextField } from '../ui/TextField';
import { MenuButton } from './MenuButton';
import { Panel } from './Panel';

interface Props {
  onBack?: () => void;
  onSaved: () => void;
}

export function ProfilePanel({ onBack, onSaved }: Props) {
  const t = useT();
  const { client, me } = useChat();
  const [name, setName] = useState(me.displayName);
  const { busy, error, run } = useAction();
  const changed = name.trim() !== '' && name.trim() !== me.displayName;

  const upload = (file: File | undefined) => {
    if (!file) return;
    void run(async () => client.setAvatar(await cropAvatar(file)));
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => client.rename(name.trim()))) onSaved();
  };

  return (
    <Panel title={t('Имя и фото')} onBack={onBack}>
      <form className="panel-form" onSubmit={(event) => void save(event)}>
        <label className="avatar-upload">
          <Avatar user={{ ...me, online: false }} />
          <span className="avatar-upload-icon">
            <CameraIcon />
          </span>
          <input
            type="file"
            accept="image/*"
            aria-label={t('Загрузить фото')}
            disabled={busy}
            onChange={(event) => {
              upload(event.target.files?.[0]);
              // Иначе тот же файл нельзя выбрать второй раз подряд
              event.target.value = '';
            }}
          />
        </label>
        <p className="panel-hint centered">
          {t('Нажмите на круг, чтобы выбрать фото')}
        </p>
        {me.avatarUrl && (
          <MenuButton
            icon={<TrashIcon />}
            label={t('Удалить фото')}
            danger
            disabled={busy}
            onClick={() => void run(() => client.removeAvatar())}
          />
        )}
        <TextField
          label={t('Имя')}
          hint={t('Ваш логин: @{username}', { username: me.username })}
          value={name}
          maxLength={48}
          autoComplete="name"
          required
          onChange={(event) => setName(event.target.value)}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy || !changed}>
          {busy ? t('Подождите…') : t('Сохранить')}
        </button>
      </form>
    </Panel>
  );
}
