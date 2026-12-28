import type { Attachment } from '@chat/shared';
import { API_URL } from '../services/config';

/** Пока файл не отправлен, у него локальный blob-адрес, потом путь на сервере. */
export const attachmentUrl = ({ url }: Attachment) =>
  url.startsWith('blob:') ? url : `${API_URL}${url}`;

export const downloadUrl = (attachment: Attachment) =>
  `${attachmentUrl(attachment)}?download`;

export function downloadAttachment(attachment: Attachment): void {
  const link = document.createElement('a');
  link.href = downloadUrl(attachment);
  link.download = attachment.name;
  link.click();
}
