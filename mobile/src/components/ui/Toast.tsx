import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotice } from '@/stores/notice-store';
import { Label } from './Label';

/** Показывает последнее короткое сообщение поверх экрана. */
export function Toast() {
  const notice = useNotice();
  const insets = useSafeAreaInsets();
  if (!notice) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.place, { bottom: insets.bottom + 90 }]}
    >
      <Label
        size={15}
        center
        color="#ffffff"
        accessibilityLiveRegion="polite"
        style={styles.toast}
      >
        {notice}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000000b3',
  },
});
