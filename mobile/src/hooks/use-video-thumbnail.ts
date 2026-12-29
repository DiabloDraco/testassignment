import type { Attachment } from '@chat/shared';
import type { VideoThumbnail } from 'expo-video';
import { useEffect, useState } from 'react';
import { videoThumbnail } from '@/services/video-thumbnails';

/** Кадр из видео или null, пока он не готов. */
export function useVideoThumbnail(
  attachment: Pick<Attachment, 'url'>,
): VideoThumbnail | null {
  const [thumbnail, setThumbnail] = useState<VideoThumbnail | null>(null);

  useEffect(() => {
    let outdated = false;
    void videoThumbnail(attachment).then((image) => {
      if (!outdated) setThumbnail(image);
    });
    return () => {
      outdated = true;
    };
    // Остальные поля того же вложения не меняются
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachment.url]);

  return thumbnail;
}
