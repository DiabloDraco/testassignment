import type { Message } from '@chat/shared';
import { StyleSheet, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Quote } from '../thread/Quote';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/icons';

interface Props {
  message: Message;
  peerName: string;
  onCancel: () => void;
}

export function ReplyBar({ message, peerName, onCancel }: Props) {
  const t = useT();
  const colors = useColors();
  return (
    <View style={styles.bar}>
      <Icon name="reply" color={colors.accent} />
      <View style={styles.quote}>
        <Quote quote={message} peerName={peerName} />
      </View>
      <IconButton icon="close" label={t('Не отвечать')} onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 12,
    paddingRight: 4,
    paddingTop: 6,
  },
  quote: { flex: 1 },
});
