import type { Attachment } from '@chat/shared';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { attachmentSource } from '@/services/attachment-source';
import { forgetPlayer, playAlone } from '@/services/playback';
import { ViewerModal } from './ViewerModal';
import { ZoomableImage } from './ZoomableImage';

interface Props {
  attachment: Attachment;
  onClose: () => void;
}

/** Фото или видео на весь экран. */
export function MediaViewer({ attachment, onClose }: Props) {
  return (
    <ViewerModal
      label={attachment.name}
      attachment={attachment}
      onClose={onClose}
    >
      {attachment.kind === 'video' ? (
        <Video attachment={attachment} />
      ) : (
        <ZoomableImage
          source={attachmentSource(attachment)}
          label={attachment.name}
        />
      )}
    </ViewerModal>
  );
}

function Video({ attachment }: { attachment: Attachment }) {
  const insets = useSafeAreaInsets();
  const player = useVideoPlayer(attachmentSource(attachment), playAlone);
  useEffect(() => () => forgetPlayer(player), [player]);
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { paddingTop: insets.top + 56, paddingBottom: insets.bottom },
      ]}
    >
      <VideoView player={player} contentFit="contain" style={{ flex: 1 }} />
    </View>
  );
}
