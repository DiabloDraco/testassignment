import { Pressable, StyleSheet } from 'react-native';
import { Label } from '../ui/Label';

interface Props {
  children: string;
  onPress?: () => void;
}

/** Тёмная плашка с белым текстом: читается на любом фоне переписки. */
export function Pill({ children, onPress }: Props) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      onPress={onPress}
      style={styles.pill}
    >
      <Label size={14} weight="500" center color="#ffffff">
        {children}
      </Label>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    maxWidth: 320,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#00000066',
  },
});
