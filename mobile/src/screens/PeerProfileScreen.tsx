import type { AttachmentGroup } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { SharedAttachments } from '@/components/profile/SharedAttachments';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

/** Кто собеседник и чем обменивались в этом диалоге. */
export function PeerProfileScreen({ id }: { id: string }) {
  const t = useT();
  const colors = useColors();
  const router = useRouter();
  const [group, setGroup] = useState<AttachmentGroup>('media');
  const loaded = useChatState((state) => state.conversations !== null);
  const conversation = useChatState((state) =>
    state.conversations?.find((c) => c.id === id),
  );

  // Диалог удалили, пока смотрели профиль
  const gone = loaded && !conversation;
  useEffect(() => {
    if (gone) router.dismissTo('/');
  }, [gone, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScreenHeader
        title={conversation?.saved ? t('Избранное') : t('Информация')}
      />
      {conversation && (
        <SharedAttachments
          key={group}
          conversationId={id}
          group={group}
          peerName={conversation.peer.displayName}
          header={
            <ProfileCard
              conversation={conversation}
              group={group}
              onGroup={setGroup}
            />
          }
        />
      )}
    </View>
  );
}
