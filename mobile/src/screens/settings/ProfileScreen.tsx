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
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';

export function ProfileScreen() {
  const t = useT();
  const router = useRouter();
  const { client, me } = useChat();
  const [name, setName] = useState(me.displayName);
  const { busy, error, run } = useAction();
  const changed = name.trim() !== '' && name.trim() !== me.displayName;

  const upload = () =>
    run(async () => {
      const photo = await pickAvatar();
      if (photo) await client.setAvatar(photo);
    });

  const save = async () => {
    if (await run(() => client.rename(name.trim()))) router.back();
  };

  return (
    <Panel title={t('Имя и фото')}>
      <AvatarButton user={me} disabled={busy} onPress={() => void upload()} />
      <Hint center>{t('Нажмите на круг, чтобы выбрать фото')}</Hint>
      {me.avatarUrl && (
        <MenuRow
          icon="trash"
          label={t('Удалить фото')}
          danger
          disabled={busy}
          onPress={() => void run(() => client.removeAvatar())}
        />
      )}
      <View style={styles.form}>
        <TextField
          label={t('Имя')}
          hint={t('Ваш логин: @{username}', { username: me.username })}
          value={name}
          maxLength={48}
          autoComplete="name"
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
