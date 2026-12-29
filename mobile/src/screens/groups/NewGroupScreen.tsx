import { MAX_GROUP_NAME, type User } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemberPicker } from '@/components/groups/MemberPicker';
import { Panel } from '@/components/settings/Panel';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/use-action';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';

export function NewGroupScreen() {
  const t = useT();
  const router = useRouter();
  const { client } = useChat();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<User[]>([]);
  const { busy, error, run } = useAction();

  const create = () =>
    run(async () => {
      const userIds = chosen.map((user) => user.id);
      const id = await client.createGroup(name.trim(), userIds);
      // replace: «назад» из новой группы ведёт к списку, а не сюда
      router.replace({ pathname: '/chat/[id]', params: { id } });
    });

  return (
    <Panel
      title={t('Новая группа')}
      footer={
        <>
          <ErrorText error={error} />
          <Button
            kind="primary"
            title={busy ? t('Подождите…') : t('Создать группу')}
            disabled={busy || !name.trim() || !chosen.length}
            onPress={() => void create()}
          />
        </>
      }
    >
      <View style={styles.name}>
        <TextField
          label={t('Название группы')}
          hint={
            chosen.length
              ? t('Выбрано: {count}', { count: chosen.length })
              : t('Выберите участников')
          }
          value={name}
          maxLength={MAX_GROUP_NAME}
          onChangeText={setName}
        />
      </View>
      <MemberPicker chosen={chosen} onChange={setChosen} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  name: { paddingHorizontal: 20, paddingTop: 12 },
});
