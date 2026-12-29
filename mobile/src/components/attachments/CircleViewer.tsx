import type { Attachment } from '@chat/shared';
import { useWindowDimensions, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { CircleAttachment } from './CircleAttachment';
import { ViewerModal } from './ViewerModal';

interface Props {
  attachment: Attachment;
  onClose: () => void;
}

/** Кружок крупно и сразу со звуком. */
export function CircleViewer({ attachment, onClose }: Props) {
  const t = useT();
  const size = Math.min(360, useWindowDimensions().width - 32);
  return (
    <ViewerModal
      label={t('Видеосообщение')}
      attachment={attachment}
      onClose={onClose}
    >
      <View style={{ alignSelf: 'center' }}>
        <CircleAttachment
          attachment={attachment}
          upload={null}
          size={size}
          visible
          withSound
        />
      </View>
    </ViewerModal>
  );
}
