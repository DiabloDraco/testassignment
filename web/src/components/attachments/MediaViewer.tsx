import type { Attachment } from '@chat/shared';
import { useT } from '../../stores/settings-store';
import { attachmentUrl, downloadUrl } from '../../utils/attachment-url';
import { CloseIcon, DownloadIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';

interface Props {
  attachment: Attachment;
  onClose: () => void;
}

/** Фото или видео на весь экран. */
export function MediaViewer({ attachment, onClose }: Props) {
  const t = useT();
  const url = attachmentUrl(attachment);
  return (
    <Modal className="viewer" label={attachment.name} onClose={onClose}>
      {attachment.kind === 'video' ? (
        <video src={url} controls autoPlay playsInline />
      ) : (
        <img src={url} alt={attachment.name} />
      )}
      <div className="viewer-actions">
        <a
          href={downloadUrl(attachment)}
          download={attachment.name}
          aria-label={t('Скачать')}
          title={t('Скачать')}
        >
          <DownloadIcon />
        </a>
        <button type="button" aria-label={t('Закрыть')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
    </Modal>
  );
}
