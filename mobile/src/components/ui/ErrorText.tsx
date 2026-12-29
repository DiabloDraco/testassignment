import { StyleSheet } from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Label } from './Label';

export function ErrorText({ error }: { error: string | null }) {
  const colors = useColors();
  if (!error) return null;
  return (
    <Label
      size={15}
      color={colors.danger}
      accessibilityRole="alert"
      style={styles.error}
    >
      {error}
    </Label>
  );
}

const styles = StyleSheet.create({
  error: { marginHorizontal: 4, marginBottom: 14 },
});
