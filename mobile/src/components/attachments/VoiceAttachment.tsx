import { type Attachment, formatDuration } from '@chat/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSeek } from '@/hooks/use-seek';
import { useVoicePlayer } from '@/hooks/use-voice-player';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { useMessageMenuOpener } from '../thread/message-menu-context';
import { Label } from '../ui/Label';
import { RoundIcon } from '../ui/RoundIcon';

const FLAT = Array.from({ length: 48 }, () => 0);
const WAVE = { width: 168, height: 28 };

interface Props {
  attachment: Attachment;
  upload: ReactNode;
  mine: boolean;
}

export function VoiceAttachment({ attachment, upload, mine }: Props) {
  const t = useT();
  const colors = useColors();
  const onLongPress = useMessageMenuOpener();
  const player = useVoicePlayer(attachment);
  const { playing, time, duration } = player;
  const { share, seekProps } = useSeek({
    range: { min: 0, max: duration, step: 0.1 },
    value: time,
    onChange: player.seek,
    onLongPress,
  });
  const levels = attachment.waveform?.length ? attachment.waveform : FLAT;
  const split = Math.round(levels.length * share);
  const color = mine ? colors.mineMeta : colors.accent;

  return (
    <View style={styles.voice}>
      {upload || (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? t('Пауза') : t('Слушать голосовое')}
          onPress={player.toggle}
          onLongPress={onLongPress}
        >
          <RoundIcon icon={playing ? 'pause' : 'play'} />
        </Pressable>
      )}
      <View>
        <View
          {...(upload ? {} : seekProps)}
          accessibilityLabel={t('Перемотка')}
          accessibilityValue={{ text: formatDuration(time) }}
          style={styles.wave}
        >
          <Svg {...WAVE} pointerEvents="none">
            <Path
              d={bars(levels, split, levels.length)}
              stroke={color}
              strokeOpacity={0.4}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Path
              d={bars(levels, 0, split)}
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </View>
        <Label size={12} color={mine ? colors.mineMeta : colors.hint}>
          {player.clock}
        </Label>
      </View>
    </View>
  );
}

/** Столбики с номерами от from до to одним контуром. */
function bars(levels: number[], from: number, to: number): string {
  const gap = WAVE.width / levels.length;
  let path = '';
  for (let index = from; index < to; index++) {
    const x = (gap * (index + 0.5)).toFixed(1);
    // Концы закруглены, поэтому столбик чуть короче своей высоты
    const height = (Math.max(6, levels[index]!) / 100) * (WAVE.height - 4);
    path += `M${x} ${((WAVE.height - height) / 2).toFixed(1)}v${height.toFixed(1)}`;
  }
  return path;
}

const styles = StyleSheet.create({
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  wave: { ...WAVE, marginBottom: 2 },
});
