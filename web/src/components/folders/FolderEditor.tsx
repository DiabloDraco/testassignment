import { chatName, type Folder } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { MenuButton } from '../settings/MenuButton';
import { Panel } from '../settings/Panel';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { TrashIcon } from '../ui/icons';
import { TextField } from '../ui/TextField';

interface Props {
  /** Нет папки: создаём новую */
  folder?: Folder;
  onBack: () => void;
}

export function FolderEditor({ folder, onBack }: Props) {
  const t = useT();
  const { client } = useChat();
  const conversations = useChatState((state) => state.conversations)?.filter(
    ({ saved }) => !saved,
  );
  const [name, setName] = useState(folder?.name ?? '');
  const [chosen, setChosen] = useState(
    () => new Set(folder?.conversationIds ?? []),
  );
  const { busy, error, run } = useAction();

  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (!next.delete(id)) next.add(id);
    setChosen(next);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const draft = { name: name.trim(), conversationIds: [...chosen] };
    if (await run(() => client.saveFolder(draft, folder?.id))) onBack();
  };

  const remove = async () => {
    if (folder && (await run(() => client.removeFolder(folder.id)))) onBack();
  };

  return (
    <Panel title={folder ? t('Папка') : t('Новая папка')} onBack={onBack}>
      <form className="panel-form" onSubmit={(event) => void save(event)}>
        <TextField
          label={t('Название')}
          value={name}
          maxLength={24}
          autoComplete="off"
          required
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className="panel-group">
          <legend>{t('Диалоги в папке')}</legend>
          {conversations?.map((conversation) => (
            <label key={conversation.id} className="option">
              <input
                type="checkbox"
                checked={chosen.has(conversation.id)}
                onChange={() => toggle(conversation.id)}
              />
              <ConversationAvatar
                conversation={{
                  ...conversation,
                  peer: { ...conversation.peer, online: false },
                }}
              />
              <span>{chatName(conversation)}</span>
            </label>
          ))}
          {!conversations?.length && (
            <p className="panel-hint">
              {t(
                'Диалогов пока нет. Папку можно создать сейчас, а заполнить позже.',
              )}
            </p>
          )}
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy || !name.trim()}>
          {busy
            ? t('Подождите…')
            : folder
              ? t('Сохранить')
              : t('Создать папку')}
        </button>
        {folder && (
          <MenuButton
            icon={<TrashIcon />}
            label={t('Удалить папку')}
            note={t('Диалоги останутся')}
            danger
            disabled={busy}
            onClick={() => void remove()}
          />
        )}
      </form>
    </Panel>
  );
}
