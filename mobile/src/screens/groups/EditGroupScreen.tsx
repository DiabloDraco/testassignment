import { type Conversation, MAX_GROUP_NAME } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MenuRow } from '@/components/settings/MenuRow';
import { Hint, Panel } from '@/components/settings/Panel';
import { AvatarButton } from '@/components/ui/AvatarButton';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/use-action';
import { pickAvatar } from '@/services/avatar-picker';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';

/** Название и фото группы. Фото сохраняется сразу. */
export function EditGroupScreen({ id }: { id: string }) {
  const conversation = useChatState((state) =>
    state.conversations?.find((c) => c.id === id),
  );
  return conversation ? <Editor conversation={conversation} /> : null;
}

function Editor({
  conversation: { id, peer },
}: {
  conversation: Conversation;
}) {
  const t = useT();
  const router = useRouter();
  const { client } = useChat();
  const [name, setName] = useState(peer.displayName);
  const { busy, error, run } = useAction();
  const changed = name.trim() !== '' && name.trim() !== peer.displayName;

  const upload = () =>
    run(async () => {
      const photo = await pickAvatar();
      if (photo) await client.setGroupAvatar(id, photo);
    });

  const save = async () => {
    if (await run(() => client.renameGroup(id, name.trim()))) router.back();
  };

  return (
    <Panel title={t('Изменить группу')}>
      <AvatarButton user={peer} disabled={busy} onPress={() => void upload()} />
      <Hint center>{t('Нажмите на круг, чтобы выбрать фото')}</Hint>
      {peer.avatarUrl && (
        <MenuRow
          icon="trash"
          label={t('Удалить фото')}
          danger
          disabled={busy}
          onPress={() => void run(() => client.removeGroupAvatar(id))}
        />
      )}
      <View style={styles.form}>
        <TextField
          label={t('Название группы')}
          value={name}
          maxLength={MAX_GROUP_NAME}
          onChangeText={setName}
        />
        <ErrorText error={error} />
        <Button
          kind="primary"
          title={busy ? t('Подождите…') : t('Сохранить')}
          disabled={busy || !changed}
          onPress={() => void save()}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: 20, paddingTop: 16 },
});
