import type { Conversation, Folder } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { Modal } from '../ui/Modal';
import { TextField } from '../ui/TextField';

interface Props {
  conversation: Conversation;
  onClose: () => void;
}

/** В каких папках лежит диалог. Отметки сохраняются сразу. */
export function FolderPicker({ conversation: { id }, onClose }: Props) {
  const t = useT();
  const { client } = useChat();
  const folders = useChatState((state) => state.folders);
  const [name, setName] = useState('');
  const { busy, error, run } = useAction();

  const toggle = (folder: Folder) => {
    const { conversationIds } = folder;
    const next = conversationIds.includes(id)
      ? conversationIds.filter((item) => item !== id)
      : [...conversationIds, id];
    void run(() =>
      client.saveFolder(
        { name: folder.name, conversationIds: next },
        folder.id,
      ),
    );
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const draft = { name: name.trim(), conversationIds: [id] };
    if (await run(() => client.saveFolder(draft))) setName('');
  };

  return (
    <Modal
      className="confirm folder-picker"
      label={t('Добавить в папку')}
      onClose={onClose}
    >
      <form onSubmit={(event) => void create(event)}>
        <h2>{t('Добавить в папку')}</h2>
        {folders.length > 0 && (
          <div className="folder-picker-list">
            {folders.map((folder) => (
              <label key={folder.id} className="option">
                <input
                  type="checkbox"
                  checked={folder.conversationIds.includes(id)}
                  disabled={busy}
                  onChange={() => toggle(folder)}
                />
                <span>{folder.name}</span>
              </label>
            ))}
          </div>
        )}
        <TextField
          label={t('Новая папка')}
          value={name}
          maxLength={24}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button className="text-button" disabled={busy || !name.trim()}>
            {t('Создать папку')}
          </button>
          <button type="button" className="text-button" onClick={onClose}>
            {t('Готово')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
