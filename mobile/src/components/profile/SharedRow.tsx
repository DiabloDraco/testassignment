import {
  type Attachment,
  attachmentParts,
  authorName,
  type Conversation,
  formatDay,
  formatDuration,
  formatSize,
} from '@chat/shared';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useOpenFile } from '@/hooks/use-download';
import type { SharedMessage } from '@/hooks/use-shared-attachments';
import { useVoicePlayer } from '@/hooks/use-voice-player';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { CircleViewer } from '../attachments/CircleViewer';
import { FileIcon } from '../attachments/FileAttachment';
import { VideoThumb } from '../attachments/VideoThumb';
import { Label } from '../ui/Label';
import { RoundIcon } from '../ui/RoundIcon';
import { Slider } from '../ui/Slider';

interface Props {
  message: SharedMessage;
  conversation: Conversation;
}

/** Строка списка: у голосовых, кружков и файлов она одинаковая. */
export function SharedRow({ message, conversation }: Props) {
  const t = useT();
  const { me } = useChat();
  const { attachment, senderId, createdAt } = message;
  const props = {
    attachment,
    author:
      senderId === me.id ? t('Вы') : authorName(conversation, message, me),
    day: formatDay(createdAt),
  };
  if (attachment.kind === 'voice') return <VoiceRow {...props} />;
  if (attachment.kind === 'circle') return <CircleRow {...props} />;
  return <FileRow {...props} />;
}

interface RowProps {
  attachment: Attachment;
  author: string;
  day: string;
}

function VoiceRow({ attachment, author, day }: RowProps) {
  const t = useT();
  const player = useVoicePlayer(attachment);
  const { playing, started, time, duration } = player;
  return (
    <>
      <Line
        icon={<RoundIcon icon={playing ? 'pause' : 'play'} />}
        title={author}
        day={day}
        note={`${t('Голосовое сообщение')}, ${player.clock}`}
        action={playing ? t('Пауза') : t('Слушать голосовое')}
        onPress={player.toggle}
      />
      {started && (
        <Slider
          label={t('Перемотка')}
          valueText={formatDuration(time)}
          range={{ min: 0, max: duration, step: 0.1 }}
          value={time}
          onChange={player.seek}
          style={styles.seek}
        />
      )}
    </>
  );
}

function CircleRow({ attachment, author, day }: RowProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Line
        icon={
          <View style={styles.circle}>
            <VideoThumb video={attachmentParts(attachment)[0]!} />
            <RoundIcon icon="play" shaded />
          </View>
        }
        title={author}
        day={day}
        note={`${t('Видеосообщение')}, ${formatDuration(attachment.duration ?? 0)}`}
        action={t('Смотреть видеосообщение')}
        onPress={() => setOpen(true)}
      />
      {open && (
        <CircleViewer attachment={attachment} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

function FileRow({ attachment, author, day }: RowProps) {
  const { busy, open } = useOpenFile(attachment);
  return (
    <Line
      icon={<FileIcon busy={busy} />}
      title={attachment.name}
      day={day}
      note={`${author}, ${formatSize(attachment.size)}`}
      disabled={busy}
      onPress={() => void open()}
    />
  );
}

interface LineProps {
  icon: ReactNode;
  title: string;
  day: string;
  note: string;
  /** Что будет по нажатию, для чтения вслух */
  action?: string;
  disabled?: boolean;
  onPress: () => void;
}

function Line({
  icon,
  title,
  day,
  note,
  action,
  disabled,
  onPress,
}: LineProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={action}
      disabled={disabled}
      android_ripple={{ color: colors.line }}
      style={styles.line}
      onPress={onPress}
    >
      {icon}
      <View style={styles.lines}>
        <View style={styles.top}>
          <Label weight="500" numberOfLines={1} style={styles.title}>
            {title}
          </Label>
          <Label size={13} color={colors.hint}>
            {day}
          </Label>
        </View>
        <Label size={14} numberOfLines={1} color={colors.hint}>
          {note}
        </Label>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  lines: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  seek: { marginLeft: 86, marginRight: 26 },
  circle: { borderRadius: 23, overflow: 'hidden' },
});
