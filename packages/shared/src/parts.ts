import type { Attachment } from './types';

/**
 * Что играть подряд. Камеру в кружке переворачивали: запись на этом
 * прерывается, поэтому в файле лежат несколько видео одно за другим,
 * и сервер отдаёт каждое по отдельности. Обычно видео одно.
 */
export function attachmentParts(attachment: Attachment): Attachment[] {
  const { parts, ...whole } = attachment;
  // Пока файл не отправлен, адрес локальный: отрезков у него нет
  if (!parts || !whole.url.startsWith('/')) return [whole];
  return parts.map(({ size, duration }, index) => ({
    ...whole,
    name: whole.name.replace(/(\.\w+)?$/, ` ${index + 1}$1`),
    size,
    duration,
    url: `${whole.url}?part=${index}`,
  }));
}
