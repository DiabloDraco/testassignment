import { StyleSheet, View } from 'react-native';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { Pill } from './Pill';

/** Вместо ленты, пока переписка грузится или если загрузить не вышло. */
export function ThreadLoading({ id }: { id: string }) {
  const t = useT();
  const { client } = useChat();
  const error = useChatState((state) => state.error);
  return (
    <View style={styles.center}>
      <Pill>{error ?? t('Загружаем переписку…')}</Pill>
      {error && (
        <Pill onPress={() => void client.openConversation(id)}>
          {t('Повторить')}
        </Pill>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
  },
});
