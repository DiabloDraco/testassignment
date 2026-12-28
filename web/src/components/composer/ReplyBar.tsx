import type { Message } from '@chat/shared';
import { Quote } from '../thread/Quote';
import { useT } from '../../stores/settings-store';
import { CloseIcon, ReplyIcon } from '../ui/icons';

interface Props {
  message: Message;
  peerName: string;
  onCancel: () => void;
}

export function ReplyBar({ message, peerName, onCancel }: Props) {
  const t = useT();
  return (
    <div className="reply-bar">
      <ReplyIcon />
      <div className="quote">
        <Quote quote={message} peerName={peerName} />
      </div>
      <button
        type="button"
        className="icon-button"
        aria-label={t('Не отвечать')}
        onClick={onCancel}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
