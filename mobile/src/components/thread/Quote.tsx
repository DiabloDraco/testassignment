import { messagePreview, type Quote as QuoteData } from '@chat/shared';
import { StyleSheet, View } from 'react-native';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Label } from '../ui/Label';

interface Props {
  quote: QuoteData;
  peerName: string;
  /** Цвет полоски и имени: у своих сообщений он зелёный */
  color?: string;
}

/** Чьё сообщение и о чём оно: в самом ответе и над полем ввода. */
export function Quote({ quote, peerName, color }: Props) {
  const { me } = useChat();
  const colors = useColors();
  // Подпись к вложению зависит от языка
  useT();
  const accent = color ?? colors.accent;
  return (
    <View style={[styles.quote, { borderLeftColor: accent }]}>
      <Label size={14} weight="600" numberOfLines={1} color={accent}>
        {quote.senderId === me.id ? me.displayName : peerName}
      </Label>
      <Label size={14} numberOfLines={1}>
        {messagePreview(quote).replace(/\s+/g, ' ')}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  quote: { flexShrink: 1, gap: 2, paddingLeft: 8, borderLeftWidth: 3 },
});
