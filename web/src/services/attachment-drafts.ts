import {
  type AttachmentDraft,
  type AttachmentInfo,
  MAX_ATTACHMENT_BYTES,
  t,
} from '@chat/shared';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MEDIA_TIMEOUT_MS = 5_000;

export const MEDIA_ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',');

export interface PreparedFiles {
  drafts: AttachmentDraft[];
  error: string | null;
}

/** Готовит файлы к отправке: узнаёт размер кадра и отсеивает слишком большие. */
export async function prepareFiles(
  files: File[],
  asFiles: boolean,
): Promise<PreparedFiles> {
  const fitting = files.filter(
    (file) => file.size > 0 && file.size <= MAX_ATTACHMENT_BYTES,
  );
  const drafts = await Promise.all(
    fitting.map(async (file) => {
      const previewUrl = URL.createObjectURL(file);
      const media = asFiles ? null : await readMedia(file, previewUrl);
      return createDraft(
        file,
        {
          kind: 'file',
          ...media,
          name: file.name || t('файл'),
          type: file.type,
        },
        previewUrl,
      );
    }),
  );
  return {
    drafts,
    error:
      fitting.length < files.length
        ? t('Пустые файлы и файлы больше 100 МБ отправить нельзя')
        : null,
  };
}

export const createDraft = (
  file: Blob,
  info: AttachmentInfo,
  previewUrl = URL.createObjectURL(file),
): AttachmentDraft => ({
  file,
  info,
  previewUrl,
  release: () => URL.revokeObjectURL(previewUrl),
});

type Media = Pick<AttachmentInfo, 'kind' | 'width' | 'height' | 'duration'>;

/** null, если браузер не может показать файл: тогда отправим его как обычный. */
async function readMedia(file: File, url: string): Promise<Media | null> {
  try {
    if (IMAGE_TYPES.includes(file.type)) {
      const image = new Image();
      image.src = url;
      await image.decode();
      return {
        kind: 'image',
        width: image.naturalWidth,
        height: image.naturalHeight,
      };
    }
    if (VIDEO_TYPES.includes(file.type)) return await readVideo(url);
  } catch {
    // Повреждённый файл или незнакомый кодек
  }
  return null;
}

function readVideo(url: string): Promise<Media | null> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const timer = setTimeout(reject, MEDIA_TIMEOUT_MS);
    video.preload = 'metadata';
    video.muted = true;
    video.onerror = reject;
    video.onloadedmetadata = () => {
      clearTimeout(timer);
      const { videoWidth: width, videoHeight: height, duration } = video;
      resolve(
        width && height
          ? {
              kind: 'video',
              width,
              height,
              duration: Number.isFinite(duration) ? duration : undefined,
            }
          : null,
      );
    };
    video.src = url;
  });
}
