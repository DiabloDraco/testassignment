import { View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { Button } from './Button';
import { Icon, type IconName } from './icons';
import { Label } from './Label';

interface Props {
  icon?: IconName;
  title?: string;
  text: string;
  action?: { title: string; onPress: () => void };
}

/** Пустой экран, загрузка или ошибка с одним действием. */
export function EmptyState({ icon, title, text, action }: Props) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      {icon && (
        <View style={styles.icon}>
          <Icon name={icon} size={44} color={colors.accent} />
        </View>
      )}
      {title && (
        <Label size={18} weight="600" center>
          {title}
        </Label>
      )}
      <Label center color={colors.hint} style={styles.text}>
        {text}
      </Label>
      {action && <Button {...action} />}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 32,
    paddingTop: 24,
    paddingBottom: 96,
  },
  icon: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderRadius: 44,
    backgroundColor: colors.accentSoft,
  },
  text: { maxWidth: 280, lineHeight: 22 },
}));
