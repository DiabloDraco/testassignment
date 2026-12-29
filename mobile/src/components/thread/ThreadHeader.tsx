import { chatName, type Conversation } from '@chat/shared';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { IconButton } from '../ui/IconButton';
import { Label } from '../ui/Label';
import { PeerStatus } from './PeerStatus';

/** Нажатие на имя открывает профиль с вложениями. */
export function ThreadHeader({
  conversation,
}: {
  conversation?: Conversation;
}) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <IconButton
        icon="back"
        label={t('К списку диалогов')}
        color={colors.text}
        onPress={() => router.dismissTo('/')}
      />
      {conversation && (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('Информация')}
          android_ripple={{ color: colors.line }}
          style={styles.peer}
          onPress={() =>
            router.push({
              pathname: '/profile/[id]',
              params: { id: conversation.id },
            })
          }
        >
          <ConversationAvatar conversation={conversation} size={42} />
          <View style={styles.lines}>
            <Label size={17} weight="600" numberOfLines={1}>
              {chatName(conversation)}
            </Label>
            <PeerStatus conversation={conversation} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    backgroundColor: colors.paper,
    boxShadow: '0 1px 3px #10232f26',
    zIndex: 1,
  },
  peer: {
    flex: 1,
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
  },
  lines: { flex: 1, gap: 2 },
}));
