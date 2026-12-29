import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/stores/settings-store';
import { createStyles } from '@/theme/use-theme';
import { Label } from './Label';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Кнопки внизу окна */
  actions: ReactNode;
}

/** Окно поверх экрана: открыто, пока смонтировано. */
export function Dialog({ title, onClose, children, actions }: Props) {
  const t = useT();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[
          styles.screen,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Закрыть')}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View accessibilityViewIsModal style={styles.card}>
          <Label
            size={19}
            weight="600"
            accessibilityRole="header"
            style={styles.title}
          >
            {title}
          </Label>
          <View style={styles.body}>{children}</View>
          <View style={styles.actions}>{actions}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = createStyles((colors) => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: colors.shade,
  },
  card: {
    flexShrink: 1,
    width: '100%',
    maxWidth: 420,
    paddingTop: 20,
    paddingBottom: 10,
    borderRadius: 18,
    backgroundColor: colors.paper,
  },
  title: { marginHorizontal: 22, marginBottom: 14 },
  body: { flexShrink: 1, paddingHorizontal: 22 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 14,
    paddingHorizontal: 10,
  },
}));
