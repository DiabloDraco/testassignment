import type { Conversation } from '@chat/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { BRAND_GRADIENT } from '@/utils/avatar-color';
import { Avatar } from './Avatar';
import { Icon } from './icons';

interface Props {
  conversation: Pick<Conversation, 'saved' | 'peer'>;
  size?: number;
  showOnline?: boolean;
}

export function ConversationAvatar({
  conversation: { saved, peer },
  size = 54,
  showOnline,
}: Props) {
  if (saved) return <SavedAvatar size={size} />;
  return <Avatar user={peer} size={size} showOnline={showOnline} />;
}

/** У «Избранного» вместо фото закладка. */
export function SavedAvatar({ size = 54 }: { size?: number }) {
  return (
    <LinearGradient
      colors={BRAND_GRADIENT}
      style={[
        styles.saved,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Icon name="bookmark" size={size / 2} color="#ffffff" filled />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  saved: { alignItems: 'center', justifyContent: 'center' },
});
