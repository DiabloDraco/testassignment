import type {
  AttachmentInfo,
  AttachmentKind,
} from '../schemas/attachments.schema.js';

/** Что браузеру можно показать на месте. Остальное он только скачивает. */
const INLINE_TYPES: Record<Exclude<AttachmentKind, 'file'>, string[]> = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  voice: ['audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg'],
  circle: ['video/mp4', 'video/webm'],
};

/**
 * Тип называет клиент, поэтому верим только списку. Иначе под видом фото
 * прислали бы HTML или SVG, и скрипт из него открылся бы на адресе чата.
 */
export function normalizeInfo(info: AttachmentInfo): AttachmentInfo {
  // Управляющие символы и половинки эмодзи не примет ни jsonb, ни заголовок
  const name = info.name.replace(/[\p{Cc}\p{Cs}]/gu, '') || 'файл';
  const type = info.type.split(';')[0].trim().toLowerCase();
  if (info.kind !== 'file' && INLINE_TYPES[info.kind].includes(type)) {
    const { parts, ...rest } = info;
    const split = info.kind === 'circle' && parts ? { parts } : {};
    return { ...rest, ...split, name, type };
  }
  return { kind: 'file', name, type: 'application/octet-stream' };
}
