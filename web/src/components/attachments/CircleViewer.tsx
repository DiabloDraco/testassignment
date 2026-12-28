import type { Attachment } from '@chat/shared';
import { useT } from '../../stores/settings-store';
import { CloseIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { CircleAttachment } from './CircleAttachment';

interface Props {
  attachment: Attachment;
  onClose: () => void;
}

/** Кружок крупно и сразу со звуком. */
export function CircleViewer({ attachment, onClose }: Props) {
  const t = useT();
  return (
    <Modal
      className="viewer circle-viewer"
      label={t('Видеосообщение')}
      onClose={onClose}
    >
      <CircleAttachment attachment={attachment} upload={null} withSound />
      <div className="viewer-actions">
        <button type="button" aria-label={t('Закрыть')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
    </Modal>
  );
}
