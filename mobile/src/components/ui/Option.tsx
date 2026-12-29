import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { createStyles, useColors } from '@/theme/use-theme';
import { Icon } from './icons';
import { Label } from './Label';

interface Props {
  kind: 'checkbox' | 'radio';
  checked: boolean;
  label: string;
  /** Мелко справа */
  note?: string;
  /** Например, аватар между отметкой и надписью */
  leading?: ReactNode;
  disabled?: boolean;
  onPress: () => void;
}

/** Строка с отметкой: одна из нескольких или сама по себе. */
export function Option({
  kind,
  checked,
  label,
  note,
  leading,
  disabled,
  onPress,
}: Props) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={kind}
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.hover }}
      style={styles.option}
    >
      <View
        style={[
          styles.mark,
          kind === 'radio' && styles.radio,
          checked && styles.checked,
          checked && kind === 'checkbox' && styles.filled,
        ]}
      >
        {checked &&
          (kind === 'radio' ? (
            <View style={styles.dot} />
          ) : (
            <Icon name="done" size={16} color={colors.onBlue} strokeWidth={3} />
          ))}
      </View>
      {leading}
      <Label style={styles.label}>{label}</Label>
      {note && (
        <Label
          size={14}
          numberOfLines={1}
          color={colors.hint}
          style={styles.note}
        >
          {note}
        </Label>
      )}
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 6,
  },
  mark: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.hint,
    borderRadius: 6,
  },
  radio: { borderRadius: 11 },
  checked: { borderColor: colors.blue },
  filled: { backgroundColor: colors.blue },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.blue,
  },
  label: { flex: 1 },
  note: { maxWidth: '40%' },
}));
