import { formatDuration } from '@chat/shared';
import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { IconButton } from '../ui/IconButton';
import { Label } from '../ui/Label';

interface Props {
  seconds: number;
  /** Кружок больше не пишется: дошёл до предела */
  full: boolean;
  /** Запись закреплена, кнопку можно не держать */
  locked: boolean;
  onCancel: () => void;
}

/** Встаёт на место поля ввода, пока идёт запись. */
export function RecordingStatus({ seconds, full, locked, onCancel }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const hint = locked
    ? full
      ? t('Готово, можно отправлять')
      : t('Идёт запись')
    : full
      ? t('Готово, отпустите кнопку')
      : t('Влево: отмена');
  return (
    <View style={styles.status}>
      {locked && (
        <IconButton
          icon="trash"
          label={t('Удалить запись')}
          color={colors.danger}
          onPress={onCancel}
        />
      )}
      {!full && <Dot />}
      <Label style={styles.time}>{formatDuration(seconds)}</Label>
      <Label
        size={15}
        center
        numberOfLines={1}
        color={colors.hint}
        style={styles.hint}
      >
        {hint}
      </Label>
    </View>
  );
}

/** Красная точка мигает, пока идёт запись. */
function Dot() {
  const styles = useStyles();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const blink = Animated.loop(
      Animated.sequence(
        [0.2, 1].map((toValue) =>
          Animated.timing(opacity, {
            toValue,
            duration: 500,
            useNativeDriver: true,
          }),
        ),
      ),
    );
    blink.start();
    return () => blink.stop();
  }, [opacity]);
  return <Animated.View style={[styles.dot, { opacity }]} />;
}

const useStyles = createStyles((colors) => ({
  status: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  dot: {
    width: 10,
    height: 10,
    marginLeft: 4,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  time: { fontVariant: ['tabular-nums'] },
  hint: { flex: 1 },
}));
