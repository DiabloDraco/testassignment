import type { ThreadMessage } from '@chat/shared';
import { CircleAttachment } from './CircleAttachment';
import { FileAttachment } from './FileAttachment';
import { MediaAttachment } from './MediaAttachment';
import { UploadButton } from './UploadButton';
import { VoiceAttachment } from './VoiceAttachment';

interface Props {
  message: ThreadMessage;
  onCancel: () => void;
}

export function AttachmentContent({ message, onCancel }: Props) {
  const { attachment } = message;
  if (!attachment) return null;

  const upload = message.id === null && message.status === 'sending' && (
    <UploadButton progress={message.progress ?? 0} onCancel={onCancel} />
  );

  switch (attachment.kind) {
    case 'image':
    case 'video':
      return <MediaAttachment attachment={attachment} upload={upload} />;
    case 'voice':
      return <VoiceAttachment attachment={attachment} upload={upload} />;
    case 'circle':
      return <CircleAttachment attachment={attachment} upload={upload} />;
    case 'file':
      return <FileAttachment attachment={attachment} upload={upload} />;
  }
}
