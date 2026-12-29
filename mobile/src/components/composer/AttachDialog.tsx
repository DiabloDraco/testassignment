import { type AttachmentDraft, formatSize } from '@chat/shared';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { PreparedFiles } from '@/services/attachment-drafts';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { VideoThumb } from '../attachments/VideoThumb';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ErrorText } from '../ui/ErrorText';
import { Label } from '../ui/Label';
import { RoundIcon } from '../ui/RoundIcon';
import { TextField } from '../ui/TextField';

interface Props {
  prepared: PreparedFiles;
  onSend: (caption: string) => void;
  onCancel: () => void;
}

/** Последний взгляд на файлы перед отправкой и подпись к ним. */
export function AttachDialog({ prepared, onSend, onCancel }: Props) {
  const t = useT();
  const { drafts, error } = prepared;
  const [caption, setCaption] = useState('');
  const many = drafts.length > 1;

  return (
    <Dialog
      title={
        many ? t('Файлы: {count}', { count: drafts.length }) : t('Отправить')
      }
      onClose={onCancel}
      actions={
        <>
          <Button title={t('Отмена')} onPress={onCancel} />
          {drafts.length > 0 && (
            <Button title={t('Отправить')} onPress={() => onSend(caption)} />
          )}
        </>
      }
    >
      <ErrorText error={error} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.previews}
      >
        {drafts.map((draft) => (
          <Preview key={draft.previewUrl} draft={draft} many={many} />
        ))}
      </ScrollView>
      {drafts.length > 0 && (
        <TextField
          label={t('Подпись')}
          maxLength={4000}
          multiline
          style={{ maxHeight: 100 }}
          value={caption}
          onChangeText={setCaption}
        />
      )}
    </Dialog>
  );
}

interface PreviewProps {
  draft: AttachmentDraft;
  many: boolean;
}

function Preview({ draft: { info, file, previewUrl }, many }: PreviewProps) {
  const colors = useColors();
  if (info.kind === 'file') {
    return (
      <View style={styles.file}>
        <RoundIcon icon="file" />
        <View style={styles.lines}>
          <Label weight="500" numberOfLines={1}>
            {info.name}
          </Label>
          <Label size={13} color={colors.hint}>
            {formatSize(file.size)}
          </Label>
        </View>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.media,
        { backgroundColor: colors.hover },
        many ? styles.tile : styles.single,
      ]}
    >
      {info.kind === 'image' ? (
        <Image
          source={previewUrl}
          contentFit={many ? 'cover' : 'contain'}
          accessibilityLabel={info.name}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <>
          <VideoThumb video={{ url: previewUrl }} />
          <RoundIcon icon="play" shaded />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 1, marginBottom: 18 },
  previews: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  file: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lines: { flex: 1, gap: 3 },
  media: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tile: { width: '48%', height: 130 },
  single: { width: '100%', height: 260 },
});
