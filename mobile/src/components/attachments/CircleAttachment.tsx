import { type Attachment, attachmentParts, formatDuration } from '@chat/shared';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { attachmentSource } from '@/services/attachment-source';
import { forgetPlayer, playAlone } from '@/services/playback';
import { useT } from '@/stores/settings-store';
import { useMessageMenuOpener } from '../thread/message-menu-context';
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
      <VideoThumb video={attachmentParts(attachment)[0]!} />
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

/** Все видео кружка подряд: их несколько, если камеру переворачивали. */
function CirclePlayer({ attachment, withSound, size }: PlayerProps) {
  const t = useT();
  const onLongPress = useMessageMenuOpener();
  const { duration = 0 } = attachment;
  const parts = attachmentParts(attachment);
  const [sound, setSound] = useState(withSound);
  const [playing, setPlaying] = useState(!withSound);
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState(0);
  /** Растёт, когда кружок надо начать сначала */
  const [run, setRun] = useState(0);
  const [control] = useState(() => ({
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
  }));

  useEffect(() => {
    if (withSound) playAlone(control);
    return () => forgetPlayer(control);
  }, [control, withSound]);

  const show = (next: number) => {
    setIndex(next);
    setTime(0);
  };

  const restart = (withVoice: boolean) => {
    show(0);
    setRun((last) => last + 1);
    setSound(withVoice);
  };

  const finish = () => {
    if (index < parts.length - 1) return show(index + 1);
    if (!sound) return show(0);
    forgetPlayer(control);
    restart(false);
    setPlaying(true);
  };

  const toggle = () => {
    if (sound && playing) return control.pause();
    if (!sound) restart(true);
    playAlone(control);
  };

  const before = parts
    .slice(0, index)
    .reduce((sum, part) => sum + (part.duration ?? 0), 0);
  const next = (index + 1) % parts.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        sound && playing ? t('Пауза') : t('Смотреть видеосообщение')
      }
      onPress={toggle}
      onLongPress={onLongPress}
      style={StyleSheet.absoluteFill}
    >
      {parts.map(
        (part, place) =>
          // Следующее видео готовим заранее, чтобы между ними не было паузы
          (place === index || place === next) && (
            <CircleVideo
              key={part.url}
              video={part}
              active={place === index}
              playing={playing}
              muted={!sound}
              loop={!sound && parts.length === 1}
              run={run}
              onTime={setTime}
              onEnd={finish}
            />
          ),
      )}
      {/* На Android видео шлёт касания ещё и от себя, с неверным местом:
          нажатие срывалось, а меню открывалось в стороне */}
      <View collapsable={false} style={StyleSheet.absoluteFill} />
      {sound && (
        <ProgressRing
          size={size}
          progress={duration ? Math.min(1, (before + time) / duration) : 0}
          inset={3}
        />
      )}
      {sound && !playing && (
        <View style={styles.center} pointerEvents="none">
          <RoundIcon icon="play" shaded />
        </View>
      )}
      <View style={styles.time} pointerEvents="none">
        <CircleTime seconds={sound ? before + time : duration} muted={!sound} />
      </View>
    </Pressable>
  );
}

interface VideoProps {
  video: Attachment;
  /** Его очередь. Остальные стоят на первом кадре и ждут */
  active: boolean;
  playing: boolean;
  muted: boolean;
  loop: boolean;
  run: number;
  onTime: (seconds: number) => void;
  onEnd: () => void;
}

function CircleVideo({
  video,
  active,
  playing,
  muted,
  loop,
  run,
  onTime,
  onEnd,
}: VideoProps) {
  const player = useVideoPlayer(
    // Кружок крутится по кругу: второй раз его качать незачем
    { ...attachmentSource(video), useCaching: true },
    (created) => {
      created.timeUpdateEventInterval = 0.1;
    },
  );

  useEffect(() => {
    player.muted = muted;
    player.loop = loop;
  }, [player, muted, loop]);

  useEffect(() => {
    player.currentTime = 0;
  }, [player, active, run]);

  useEffect(() => {
    if (active && playing) player.play();
    else player.pause();
    // run: доигравшее видео само с начала не пойдёт
  }, [player, active, playing, run]);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (active) onTime(currentTime);
  });
  useEventListener(player, 'playToEnd', () => {
    if (active && !loop) onEnd();
  });

  return (
    <VideoView
      player={player}
      nativeControls={false}
      contentFit="cover"
      // Обычная поверхность не обрезается по кругу
      surfaceType="textureView"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, !active && styles.waiting]}
    />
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
  waiting: { opacity: 0 },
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
