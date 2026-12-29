import type { ThreadMessage } from '@chat/shared';
import { useMessageVisible } from '@/stores/visible-messages-store';
import { CircleAttachment } from './CircleAttachment';
import { FileAttachment } from './FileAttachment';
import { MediaAttachment } from './MediaAttachment';
import { UploadButton } from './UploadButton';
import { VoiceAttachment } from './VoiceAttachment';

interface Props {
  message: ThreadMessage;
  mine: boolean;
  onCancel: () => void;
}

export function AttachmentContent({ message, mine, onCancel }: Props) {
  const visible = useMessageVisible(message.clientId);
  const { attachment } = message;
  if (!attachment) return null;

  const { kind } = attachment;
  const upload = message.id === null && message.status === 'sending' && (
    <UploadButton
      progress={message.progress ?? 0}
      shaded={kind !== 'voice' && kind !== 'file'}
      onCancel={onCancel}
    />
  );

  switch (kind) {
    case 'image':
    case 'video':
      return <MediaAttachment attachment={attachment} upload={upload} />;
    case 'voice':
      return (
        <VoiceAttachment attachment={attachment} upload={upload} mine={mine} />
      );
    case 'circle':
      return (
        <CircleAttachment
          attachment={attachment}
          upload={upload}
          visible={visible}
        />
      );
    case 'file':
      return <FileAttachment attachment={attachment} upload={upload} />;
  }
}
