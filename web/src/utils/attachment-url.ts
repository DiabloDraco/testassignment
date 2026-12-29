import { type Attachment, attachmentParts } from '@chat/shared';
import { API_URL } from '../services/config';

/** Пока файл не отправлен, у него локальный blob-адрес, потом путь на сервере. */
export const attachmentUrl = ({ url }: Attachment) =>
  url.startsWith('blob:') ? url : `${API_URL}${url}`;

export const downloadUrl = (attachment: Attachment) =>
  `${attachmentUrl(attachment)}${attachment.url.includes('?') ? '&' : '?'}download`;

export function downloadAttachment(attachment: Attachment): void {
  for (const part of attachmentParts(attachment)) {
    const link = document.createElement('a');
    link.href = downloadUrl(part);
    link.download = part.name;
    link.click();
  }
}
