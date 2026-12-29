import { type Attachment, formatDuration } from '@chat/shared';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { attachmentSource } from '@/services/attachment-source';
import { forgetPlayer, playAlone } from '@/services/playback';
import { useT } from '@/stores/settings-store';
import { Icon } from '../ui/icons';
import { Label } from '../ui/Label';
import { ProgressRing } from '../ui/ProgressRing';
import { RoundIcon } from '../ui/RoundIcon';
import { VideoThumb } from './VideoThumb';

export const CIRCLE_SIZE = 240;

interface Props {
  attachment: Attachment;
  upload: ReactNode;
  /** Кружок на экране, и ему пора крутиться */
  visible: boolean;
  /** Играть со звуком сразу, а не после нажатия */
  withSound?: boolean;
  size?: number;
}

/**
 * Кружок. Пока он на экране, крутится без звука, а по нажатию играет
 * с начала и со звуком. За экраном остаётся только кадр: плееров на телефоне
 * может быть немного.
 */
export function CircleAttachment({
  attachment,
  upload,
  visible,
  withSound = false,
  size = CIRCLE_SIZE,
}: Props) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.circle, round]}>
      <VideoThumb video={attachment} />
      {visible && (
        <CirclePlayer
          // После отправки адрес меняется: нужен новый плеер
          key={attachment.url}
          attachment={attachment}
          withSound={withSound}
          size={size}
        />
      )}
      {!visible && (
        <View style={styles.time}>
          <CircleTime seconds={attachment.duration ?? 0} muted />
        </View>
      )}
      {upload && <View style={styles.center}>{upload}</View>}
    </View>
  );
}

interface PlayerProps {
  attachment: Attachment;
  withSound: boolean;
  size: number;
}

function CirclePlayer({ attachment, withSound, size }: PlayerProps) {
  const t = useT();
  const { duration = 0 } = attachment;
  const [sound, setSound] = useState(withSound);
  const player = useVideoPlayer(
    // Кружок крутится по кругу: второй раз его качать незачем
    { ...attachmentSource(attachment), useCaching: true },
    (created) => {
      created.loop = !withSound;
      created.muted = !withSound;
      created.timeUpdateEventInterval = 0.1;
      if (withSound) playAlone(created);
      else created.play();
    },
  );
  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  useEffect(() => () => forgetPlayer(player), [player]);

  const mute = (muted: boolean) => {
    player.muted = muted;
    player.loop = muted;
    player.currentTime = 0;
    setSound(!muted);
  };

  useEventListener(player, 'playToEnd', () => {
    if (!sound) return;
    forgetPlayer(player);
    mute(true);
    player.play();
  });

  const toggle = () => {
    if (sound && isPlaying) return player.pause();
    if (!sound) mute(false);
    playAlone(player);
  };

  const played = sound && duration ? currentTime / duration : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        sound && isPlaying ? t('Пауза') : t('Смотреть видеосообщение')
      }
      onPress={toggle}
      style={StyleSheet.absoluteFill}
    >
      <VideoView
        player={player}
        nativeControls={false}
        contentFit="cover"
        // Обычная поверхность не обрезается по кругу
        surfaceType="textureView"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      {sound && <ProgressRing size={size} progress={played} inset={3} />}
      {sound && !isPlaying && (
        <View style={styles.center} pointerEvents="none">
          <RoundIcon icon="play" shaded />
        </View>
      )}
      <View style={styles.time} pointerEvents="none">
        <CircleTime seconds={sound ? currentTime : duration} muted={!sound} />
      </View>
    </Pressable>
  );
}

function CircleTime({ seconds, muted }: { seconds: number; muted: boolean }) {
  return (
    <View style={styles.pill}>
      <Label size={12} color="#ffffff">
        {formatDuration(seconds)}
      </Label>
      {muted && <Icon name="muted" size={14} color="#ffffff" />}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', backgroundColor: '#00000040' },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { position: 'absolute', bottom: 14, left: 0, right: 0 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 11,
    backgroundColor: '#00000073',
  },
});
