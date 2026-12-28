import { type Attachment, formatSize } from '@chat/shared';
import type { ReactNode } from 'react';
import { useT } from '../../stores/settings-store';
import { downloadUrl } from '../../utils/attachment-url';
import { FileIcon } from '../ui/icons';

interface Props {
  attachment: Attachment;
  upload: ReactNode;
}

export function FileAttachment({ attachment, upload }: Props) {
  const t = useT();
  const details = (
    <>
      <span className="file-name">{attachment.name}</span>
      <small>{formatSize(attachment.size)}</small>
    </>
  );

  if (upload) {
    return (
      <div className="file">
        {upload}
        {details}
      </div>
    );
  }
  return (
    <a
      className="file"
      href={downloadUrl(attachment)}
      download={attachment.name}
      title={t('Скачать')}
    >
      <span className="round">
        <FileIcon />
      </span>
      {details}
    </a>
  );
}
