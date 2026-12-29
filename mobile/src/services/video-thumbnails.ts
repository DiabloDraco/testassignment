import type { Attachment } from '@chat/shared';
import {
  clearVideoCacheAsync,
  createVideoPlayer,
  type VideoThumbnail,
} from 'expo-video';
import { attachmentSource } from './attachment-source';

const MAX_WIDTH = 480;
/** Не нулевой: на первом кадре камера часто ещё чёрная */
const AT_SECONDS = 0.1;

type Video = Pick<Attachment, 'url'>;

const cache = new Map<string, Promise<VideoThumbnail | null>>();
let queue: Promise<unknown> = Promise.resolve();

/** Кадр из видео. null, если телефон не смог его прочитать. */
export function videoThumbnail(
  attachment: Video,
): Promise<VideoThumbnail | null> {
  const known = cache.get(attachment.url);
  if (known) return known;
  // По одному: десяток видео сразу забил бы и память, и сеть
  const next = queue.then(() => generate(attachment)).catch(() => null);
  queue = next;
  cache.set(attachment.url, next);
  // Могла пропасть связь: в следующий раз попробуем снова
  void next.then((image) => image ?? cache.delete(attachment.url));
  return next;
}

/** Кадры и сами видео, которые успели просмотреть. */
export function forgetVideos(): void {
  cache.clear();
  // Пока плеер на экране жив, кеш занят: тогда он останется до следующего раза
  clearVideoCacheAsync().catch(() => undefined);
}

async function generate(attachment: Video): Promise<VideoThumbnail | null> {
  const player = createVideoPlayer(attachmentSource(attachment));
  try {
    const [image] = await player.generateThumbnailsAsync([AT_SECONDS], {
      maxWidth: MAX_WIDTH,
    });
    return image ?? null;
  } finally {
    player.release();
  }
}
