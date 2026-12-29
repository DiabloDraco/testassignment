import { type Attachment, formatDuration } from '@chat/shared';
import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { attachmentSource } from '@/services/attachment-source';
import { useT } from '@/stores/settings-store';
import { useMessageMenuOpener } from '../thread/message-menu-context';
import { Label } from '../ui/Label';
import { RoundIcon } from '../ui/RoundIcon';
import { MediaViewer } from './MediaViewer';
import { VideoThumb } from './VideoThumb';

const MAX_WIDTH = 340;
const MAX_HEIGHT = 400;
const MIN_WIDTH = 140;

/** Размер известен заранее, поэтому лента не прыгает, пока фото грузится. */
function fit({ width = 320, height = 240 }: Attachment, room: number) {
  const scale = Math.min(1, room / width, MAX_HEIGHT / height);
  return {
    width: Math.max(MIN_WIDTH, Math.round(width * scale)),
    height: Math.max(MIN_WIDTH / 2, Math.round(height * scale)),
  };
}

interface Props {
  attachment: Attachment;
  upload: ReactNode;
  /** Сторона квадратной плитки. Без неё размер зависит от самого фото */
  tile?: number;
}

export function MediaAttachment({ attachment, upload, tile }: Props) {
  const t = useT();
  const onLongPress = useMessageMenuOpener();
  const [open, setOpen] = useState(false);
  const screen = useWindowDimensions();
  const size = tile
    ? { width: tile, height: tile }
    : fit(attachment, Math.min(MAX_WIDTH, screen.width * 0.76));
  const video = attachment.kind === 'video';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={video ? t('Смотреть видео') : t('Открыть фото')}
      onPress={() => setOpen(true)}
      onLongPress={onLongPress}
      style={[styles.media, size]}
    >
      {video ? (
        <VideoThumb video={attachment} />
      ) : (
        <Image
          source={attachmentSource(attachment)}
          contentFit="cover"
          transition={150}
          recyclingKey={attachment.url}
          style={StyleSheet.absoluteFill}
        />
      )}
      {upload || (video && <RoundIcon icon="play" shaded />)}
      {video && attachment.duration !== undefined && (
        <View style={styles.duration}>
          <Label size={12} color="#ffffff">
            {formatDuration(attachment.duration)}
          </Label>
        </View>
      )}
      {open && (
        <MediaViewer attachment={attachment} onClose={() => setOpen(false)} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  media: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#00000026',
  },
  duration: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#00000073',
  },
});
