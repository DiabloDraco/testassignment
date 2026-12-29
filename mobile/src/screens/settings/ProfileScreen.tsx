import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MenuRow } from '@/components/settings/MenuRow';
import { Hint, Panel } from '@/components/settings/Panel';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Icon } from '@/components/ui/icons';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/use-action';
import { pickAvatar } from '@/services/avatar-picker';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

export function ProfileScreen() {
  const t = useT();
  const colors = useColors();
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Загрузить фото')}
        disabled={busy}
        style={styles.photo}
        onPress={() => void upload()}
      >
        <Avatar user={me} size={120} />
        <View
          style={[
            styles.camera,
            { backgroundColor: colors.blue, borderColor: colors.paper },
          ]}
        >
          <Icon name="camera" size={20} color="#ffffff" />
        </View>
      </Pressable>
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
  photo: { alignSelf: 'center', marginTop: 16, marginBottom: 8 },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderRadius: 20,
  },
  form: { paddingHorizontal: 20, paddingTop: 16 },
});
