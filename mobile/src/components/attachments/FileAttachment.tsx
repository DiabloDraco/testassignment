import { type Attachment, formatSize } from '@chat/shared';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useOpenFile } from '@/hooks/use-download';
import { useColors } from '@/theme/use-theme';
import { useMessageMenuOpener } from '../thread/message-menu-context';
import { Label } from '../ui/Label';
import { RoundIcon } from '../ui/RoundIcon';

interface Props {
  attachment: Attachment;
  upload: ReactNode;
}

export function FileAttachment({ attachment, upload }: Props) {
  const colors = useColors();
  const onLongPress = useMessageMenuOpener();
  const { busy, open } = useOpenFile(attachment);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy || Boolean(upload)}
      onPress={() => void open()}
      onLongPress={onLongPress}
      style={styles.file}
    >
      {upload || <FileIcon busy={busy} />}
      <View style={styles.lines}>
        <Label weight="500" numberOfLines={2}>
          {attachment.name}
        </Label>
        <Label size={13} color={colors.hint}>
          {formatSize(attachment.size)}
        </Label>
      </View>
    </Pressable>
  );
}

/** Пока файл качается, вместо значка крутится ожидание. */
export function FileIcon({ busy }: { busy: boolean }) {
  const colors = useColors();
  if (!busy) return <RoundIcon icon="file" />;
  return (
    <View style={[styles.busy, { backgroundColor: colors.blue }]}>
      <ActivityIndicator color="#ffffff" />
    </View>
  );
}

const styles = StyleSheet.create({
  file: {
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  lines: { flexShrink: 1, gap: 3 },
  busy: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
  },
});
