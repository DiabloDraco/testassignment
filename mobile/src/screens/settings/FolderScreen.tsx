import { chatName } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MenuRow } from '@/components/settings/MenuRow';
import { Group, Hint, Panel } from '@/components/settings/Panel';
import { Button } from '@/components/ui/Button';
import { ConversationAvatar } from '@/components/ui/ConversationAvatar';
import { ErrorText } from '@/components/ui/ErrorText';
import { Option } from '@/components/ui/Option';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/use-action';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';

/** Имя папки и диалоги в ней. Папки с таким id нет: создаём новую. */
export function FolderScreen({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const { client } = useChat();
  const folder = useChatState((state) =>
    state.folders.find((item) => item.id === id),
  );
  const conversations = useChatState((state) => state.conversations)?.filter(
    ({ saved }) => !saved,
  );
  const [name, setName] = useState(folder?.name ?? '');
  const [chosen, setChosen] = useState(
    () => new Set(folder?.conversationIds ?? []),
  );
  const { busy, error, run } = useAction();

  const toggle = (conversationId: string) => {
    const next = new Set(chosen);
    if (!next.delete(conversationId)) next.add(conversationId);
    setChosen(next);
  };

  const save = async () => {
    const draft = { name: name.trim(), conversationIds: [...chosen] };
    if (await run(() => client.saveFolder(draft, folder?.id))) router.back();
  };

  const remove = async () => {
    if (folder && (await run(() => client.removeFolder(folder.id))))
      router.back();
  };

  return (
    <Panel title={folder ? t('Папка') : t('Новая папка')}>
      <View style={styles.name}>
        <TextField
          label={t('Название')}
          value={name}
          maxLength={24}
          onChangeText={setName}
        />
      </View>
      <Group title={t('Диалоги в папке')} inset>
        {conversations?.map((conversation) => (
          <Option
            key={conversation.id}
            kind="checkbox"
            label={chatName(conversation)}
            leading={
              <ConversationAvatar conversation={conversation} size={40} />
            }
            checked={chosen.has(conversation.id)}
            onPress={() => toggle(conversation.id)}
          />
        ))}
      </Group>
      {!conversations?.length && (
        <Hint>
          {t(
            'Диалогов пока нет. Папку можно создать сейчас, а заполнить позже.',
          )}
        </Hint>
      )}
      <View style={styles.save}>
        <ErrorText error={error} />
        <Button
          kind="primary"
          disabled={busy || !name.trim()}
          title={
            busy
              ? t('Подождите…')
              : folder
                ? t('Сохранить')
                : t('Создать папку')
          }
          onPress={() => void save()}
        />
      </View>
      {folder && (
        <MenuRow
          icon="trash"
          label={t('Удалить папку')}
          note={t('Диалоги останутся')}
          danger
          disabled={busy}
          onPress={() => void remove()}
        />
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  name: { paddingHorizontal: 20, paddingTop: 12 },
  save: { paddingHorizontal: 20, paddingVertical: 16 },
});
