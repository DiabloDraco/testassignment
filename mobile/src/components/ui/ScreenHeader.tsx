import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { IconButton } from './IconButton';
import { Label } from './Label';

/** Шапка экрана: стрелка назад и заголовок. */
export function ScreenHeader({ title }: { title: string }) {
  const t = useT();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <IconButton
        icon="back"
        label={t('Назад')}
        color={colors.text}
        onPress={() =>
          router.canGoBack() ? router.back() : router.dismissTo('/')
        }
      />
      <Label
        size={20}
        weight="600"
        numberOfLines={1}
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  title: { flex: 1 },
});
