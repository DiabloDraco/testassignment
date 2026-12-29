import type { Conversation, Folder } from '@chat/shared';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useAction } from '@/hooks/use-action';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ErrorText } from '../ui/ErrorText';
import { Option } from '../ui/Option';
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

  const create = async () => {
    const draft = { name: name.trim(), conversationIds: [id] };
    if (await run(() => client.saveFolder(draft))) setName('');
  };

  return (
    <Dialog
      title={t('Добавить в папку')}
      onClose={onClose}
      actions={
        <>
          <Button
            title={t('Создать папку')}
            disabled={busy || !name.trim()}
            onPress={() => void create()}
          />
          <Button title={t('Готово')} onPress={onClose} />
        </>
      }
    >
      {folders.length > 0 && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, flexShrink: 1, marginBottom: 14 }}
        >
          {folders.map((folder) => (
            <Option
              key={folder.id}
              kind="checkbox"
              label={folder.name}
              checked={folder.conversationIds.includes(id)}
              disabled={busy}
              onPress={() => toggle(folder)}
            />
          ))}
        </ScrollView>
      )}
      <TextField
        label={t('Новая папка')}
        value={name}
        maxLength={24}
        onChangeText={setName}
      />
      <ErrorText error={error} />
    </Dialog>
  );
}
