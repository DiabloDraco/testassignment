import { LANGUAGES } from '@chat/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { MenuRow } from '@/components/settings/MenuRow';
import { Group, Panel } from '@/components/settings/Panel';
import { Avatar } from '@/components/ui/Avatar';
import { Label } from '@/components/ui/Label';
import { useChat, useChatState } from '@/stores/chat-store';
import { signOut } from '@/stores/session-store';
import { useSettings, useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

export function SettingsScreen() {
  const t = useT();
  const colors = useColors();
  const router = useRouter();
  const { me } = useChat();
  const { language } = useSettings();
  const folderCount = useChatState((state) => state.folders.length);

  return (
    <Panel title={t('Настройки')}>
      <View style={styles.card}>
        <Avatar user={me} size={120} />
        <Label size={22} weight="600" center style={styles.name}>
          {me.displayName}
        </Label>
        <Label color={colors.hint}>@{me.username}</Label>
      </View>
      <Group>
        <MenuRow
          icon="pencil"
          label={t('Имя и фото')}
          onPress={() => router.push('/settings/profile')}
        />
        <MenuRow
          icon="brush"
          label={t('Оформление')}
          onPress={() => router.push('/settings/appearance')}
        />
        <MenuRow
          icon="folder"
          label={t('Папки с диалогами')}
          note={folderCount ? String(folderCount) : undefined}
          onPress={() => router.push('/settings/folders')}
        />
        <MenuRow
          icon="globe"
          label={t('Язык')}
          note={LANGUAGES.find(([id]) => id === language)?.[1]}
          onPress={() => router.push('/settings/language')}
        />
      </Group>
      <MenuRow icon="signOut" label={t('Выйти')} danger onPress={signOut} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 4, padding: 20 },
  name: { marginTop: 12 },
});
