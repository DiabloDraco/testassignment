import { Pressable, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { Badge } from '../ui/Badge';
import { Icon } from '../ui/icons';

interface Props {
  unread: number;
  onPress: () => void;
}

/** Стрелка к последним сообщениям. На ней видно, сколько пришло новых. */
export function ScrollDownButton({ unread, onPress }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('К последним сообщениям')}
      hitSlop={6}
      onPress={onPress}
      style={styles.button}
    >
      <Icon name="down" color={colors.hint} />
      <View style={styles.badge}>
        <Badge small count={unread} label={String(unread)} />
      </View>
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  button: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
    backgroundColor: colors.paper,
    boxShadow: '0 1px 3px #10232f40',
  },
  badge: {
    position: 'absolute',
    top: -9,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
}));
