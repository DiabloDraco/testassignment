import { type Conversation, MAX_GROUP_NAME } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { cropAvatar } from '../../utils/crop-avatar';
import { MenuButton } from '../settings/MenuButton';
import { AvatarUpload } from '../ui/AvatarUpload';
import { TrashIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { TextField } from '../ui/TextField';

interface Props {
  conversation: Conversation;
  onClose: () => void;
}

/** Название и фото группы. Фото сохраняется сразу. */
export function GroupEditor({ conversation: { id, peer }, onClose }: Props) {
  const t = useT();
  const { client } = useChat();
  const [name, setName] = useState(peer.displayName);
  const { busy, error, run } = useAction();
  const changed = name.trim() !== '' && name.trim() !== peer.displayName;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!changed || (await run(() => client.renameGroup(id, name.trim())))) {
      onClose();
    }
  };

  return (
    <Modal
      className="confirm group-editor"
      label={t('Изменить группу')}
      onClose={onClose}
    >
      <form onSubmit={(event) => void save(event)}>
        <h2>{t('Изменить группу')}</h2>
        <AvatarUpload
          user={peer}
          disabled={busy}
          onPick={(file) =>
            void run(async () =>
              client.setGroupAvatar(id, await cropAvatar(file)),
            )
          }
        />
        {peer.avatarUrl && (
          <MenuButton
            icon={<TrashIcon />}
            label={t('Удалить фото')}
            danger
            disabled={busy}
            onClick={() => void run(() => client.removeGroupAvatar(id))}
          />
        )}
        <TextField
          label={t('Название группы')}
          value={name}
          maxLength={MAX_GROUP_NAME}
          autoComplete="off"
          required
          onChange={(event) => setName(event.target.value)}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onClose}>
            {t('Отмена')}
          </button>
          <button className="text-button" disabled={busy || !name.trim()}>
            {t('Сохранить')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
