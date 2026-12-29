import type { Attachment } from '@chat/shared';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { useVideoThumbnail } from '@/hooks/use-video-thumbnail';

/** Кадр из видео на всю площадь родителя. */
export function VideoThumb({ video }: { video: Pick<Attachment, 'url'> }) {
  const thumbnail = useVideoThumbnail(video);
  return (
    <Image
      source={thumbnail}
      contentFit="cover"
      transition={150}
      style={StyleSheet.absoluteFill}
    />
  );
}
