import { formatPresence, type User } from '@chat/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';
import { Label } from '../ui/Label';

interface Props {
  member: User;
  isMe: boolean;
  isOwner: boolean;
  onPress: () => void;
  /** Нет: исключить этого человека нельзя */
  onExclude?: () => void;
}

export function MemberRow({
  member,
  isMe,
  isOwner,
  onPress,
  onExclude,
}: Props) {
  const t = useT();
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        disabled={isMe}
        android_ripple={{ color: colors.line }}
        style={styles.member}
        onPress={onPress}
      >
        <Avatar user={member} size={42} showOnline />
        <View style={styles.lines}>
          <Label weight="500" numberOfLines={1}>
            {member.displayName}
          </Label>
          <Label size={14} numberOfLines={1} color={colors.hint}>
            {isMe ? t('Вы') : formatPresence(member)}
          </Label>
        </View>
        {isOwner && (
          <Label size={14} color={colors.hint}>
            {t('создатель')}
          </Label>
        )}
      </Pressable>
      {onExclude && (
        <IconButton
          icon="close"
          label={t('Исключить из группы: {name}', {
            name: member.displayName,
          })}
          onPress={onExclude}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  member: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: 20,
    paddingRight: 12,
  },
  lines: { flex: 1, gap: 2 },
});
