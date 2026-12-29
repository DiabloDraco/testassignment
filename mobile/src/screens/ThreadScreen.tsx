import { authorName } from '@chat/shared';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { AttachDialog } from '@/components/composer/AttachDialog';
import { Composer } from '@/components/composer/Composer';
import { ReplyBar } from '@/components/composer/ReplyBar';
import { MessageList } from '@/components/thread/MessageList';
import { ThreadHeader } from '@/components/thread/ThreadHeader';
import { ThreadLoading } from '@/components/thread/ThreadLoading';
import { Wallpaper } from '@/components/thread/Wallpaper';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAttachments } from '@/hooks/use-attachments';
import { useBackPress } from '@/hooks/use-back-press';
import { useOpenConversation } from '@/hooks/use-open-conversation';
import { useReply } from '@/hooks/use-reply';
import { useChat, useChatState } from '@/stores/chat-store';
import { useDarkTheme, useSettings, useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

export function ThreadScreen({ id }: { id: string }) {
  const t = useT();
  const colors = useColors();
  const dark = useDarkTheme();
  const { wallpaper } = useSettings();
  const router = useRouter();
  const { client, me } = useChat();
  const { conversation, missing } = useOpenConversation(id);
  const thread = useChatState((state) => state.threads[id]);
  const attachments = useAttachments(id);
  const { replyTo, start: startReply, cancel: cancelReply } = useReply(thread);
  useBackPress(Boolean(replyTo), cancelReply);

  if (missing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper }}>
        <EmptyState
          text={t('Такого диалога нет')}
          action={{
            title: t('К списку диалогов'),
            onPress: () => router.dismissTo('/'),
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Wallpaper name={wallpaper} dark={dark} />
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ThreadHeader conversation={conversation} />
        {thread && conversation ? (
          <>
            <View style={styles.screen}>
              <MessageList
                conversation={conversation}
                thread={thread}
                onReply={startReply}
              />
            </View>
            <Composer
              draftKey={`${me.id}:${id}`}
              reply={
                replyTo && (
                  <ReplyBar
                    message={replyTo}
                    author={authorName(conversation, replyTo, me)}
                    onCancel={cancelReply}
                  />
                )
              }
              replyId={replyTo?.id}
              onSend={(text) => {
                client.send(id, text, replyTo);
                cancelReply();
              }}
              onRecorded={(draft) => {
                void client.sendAttachments(id, [draft], '', replyTo);
                cancelReply();
              }}
              onMedia={attachments.pickMedia}
              onFiles={attachments.pickFiles}
              onTyping={() => client.notifyTyping(id)}
            />
            {attachments.prepared && (
              <AttachDialog
                prepared={attachments.prepared}
                onSend={(caption) => {
                  attachments.send(caption, replyTo);
                  cancelReply();
                }}
                onCancel={attachments.cancel}
              />
            )}
          </>
        ) : (
          <ThreadLoading id={id} />
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
