import { membersText, type Message } from '@chat/shared';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAction } from '@/hooks/use-action';
import { usePeople } from '@/hooks/use-people-search';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Avatar } from '../ui/Avatar';
import { ConversationAvatar, SavedAvatar } from '../ui/ConversationAvatar';
import { ErrorText } from '../ui/ErrorText';
import { IconButton } from '../ui/IconButton';
import { Label } from '../ui/Label';
import { Row } from '../ui/Row';
import { SearchField } from '../ui/SearchField';

interface Props {
  message: Message;
  /** Имя того, кому переслали */
  onDone: (name: string) => void;
  onClose: () => void;
}

/** Выбор чата: свои диалоги, а при поиске ещё и люди, с которыми их не было. */
export function ForwardDialog({ message, onDone, onClose }: Props) {
  const t = useT();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { client } = useChat();
  const conversations = useChatState((state) => state.conversations) ?? [];
  const [query, setQuery] = useState('');
  const { people } = usePeople(query.trim());
  const { busy, error, run } = useAction();

  const wanted = query.trim().toLowerCase();
  const matches = (...names: string[]) =>
    names.some((name) => name.toLowerCase().includes(wanted));
  const chats = conversations.filter(
    ({ saved, peer }) => !saved && matches(peer.displayName, peer.username),
  );
  const known = new Set(conversations.map(({ peer }) => peer.id));
  const strangers = (people ?? []).filter(({ id }) => !known.has(id));
  const showSaved = matches(t('Избранное'));

  const forward = async (name: string, target: () => Promise<string>) => {
    const sent = await run(async () =>
      client.forwardMessage(message.id, await target()),
    );
    if (sent) onDone(name);
  };

  return (
    <Modal
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={{
          flex: 1,
          paddingTop: insets.top,
          backgroundColor: colors.paper,
        }}
      >
        <View style={styles.head}>
          <IconButton
            icon="close"
            label={t('Закрыть')}
            color={colors.text}
            onPress={onClose}
          />
          <Label size={20} weight="600" accessibilityRole="header">
            {t('Переслать')}
          </Label>
        </View>
        <View style={styles.search}>
          <SearchField value={query} onChangeText={setQuery} />
        </View>
        <ErrorText error={error} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom }}
        >
          {showSaved && (
            <Row
              avatar={<SavedAvatar />}
              title={t('Избранное')}
              text={t('Сохранить у себя')}
              disabled={busy}
              onPress={() => void forward(t('Избранное'), client.openSaved)}
            />
          )}
          {chats.map((conversation) => (
            <Row
              key={conversation.id}
              avatar={<ConversationAvatar conversation={conversation} />}
              title={conversation.peer.displayName}
              text={
                conversation.group
                  ? membersText(conversation.group)
                  : `@${conversation.peer.username}`
              }
              disabled={busy}
              onPress={() =>
                void forward(
                  conversation.peer.displayName,
                  async () => conversation.id,
                )
              }
            />
          ))}
          {strangers.length > 0 && (
            <Label
              size={14}
              weight="600"
              color={colors.accent}
              accessibilityRole="header"
              style={styles.title}
            >
              {t('Другие люди')}
            </Label>
          )}
          {strangers.map((user) => (
            <Row
              key={user.id}
              avatar={<Avatar user={user} />}
              title={user.displayName}
              text={`@${user.username}`}
              disabled={busy}
              onPress={() =>
                void forward(user.displayName, () => client.openDirect(user.id))
              }
            />
          ))}
          {!showSaved && !chats.length && people && !strangers.length && (
            <Label center color={colors.hint} style={styles.title}>
              {t('Никого не нашли')}
            </Label>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  head: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
  },
  search: { flexDirection: 'row', paddingHorizontal: 14, paddingBottom: 8 },
  title: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
});
