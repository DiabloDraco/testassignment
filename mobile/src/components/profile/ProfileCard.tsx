import {
  type AttachmentGroup,
  chatName,
  type Conversation,
} from '@chat/shared';
import { StyleSheet, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { GroupInfo } from '../groups/GroupInfo';
import { PeerStatus } from '../thread/PeerStatus';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { Label } from '../ui/Label';
import { Tab } from '../ui/Tab';

interface Props {
  conversation: Conversation;
  group: AttachmentGroup;
  onGroup: (group: AttachmentGroup) => void;
}

/** Кто собеседник и вкладки того, чем обменивались. */
export function ProfileCard({ conversation, group, onGroup }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const { saved, peer } = conversation;
  const tabs: [AttachmentGroup, string][] = [
    ['media', t('Медиа')],
    ['files', t('Файлы')],
    ['voice', t('Голосовые')],
  ];
  return (
    <>
      <View style={styles.card}>
        <ConversationAvatar conversation={conversation} size={120} />
        <Label size={22} weight="600" center style={styles.name}>
          {chatName(conversation)}
        </Label>
        <PeerStatus conversation={conversation} />
      </View>
      {conversation.group && (
        <GroupInfo conversation={conversation} group={conversation.group} />
      )}
      {!saved && !conversation.group && (
        <View style={styles.info}>
          <Label size={14} color={colors.hint}>
            {t('Логин')}
          </Label>
          <Label selectable>@{peer.username}</Label>
        </View>
      )}
      <View
        style={styles.tabs}
        accessibilityRole="tablist"
        accessibilityLabel={t('Вложения')}
      >
        {tabs.map(([key, label]) => (
          <Tab
            key={key}
            stretch
            label={label}
            active={key === group}
            onPress={() => onGroup(key)}
          />
        ))}
      </View>
    </>
  );
}

const useStyles = createStyles((colors) => ({
  card: { alignItems: 'center', gap: 4, padding: 20 },
  name: { marginTop: 12 },
  info: {
    gap: 3,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
}));
