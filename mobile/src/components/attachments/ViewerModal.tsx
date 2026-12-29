import type { Attachment } from '@chat/shared';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { download } from '@/hooks/use-download';
import { useT } from '@/stores/settings-store';
import { IconButton } from '../ui/IconButton';
import { Toast } from '../ui/Toast';

interface Props {
  label: string;
  attachment: Attachment;
  onClose: () => void;
  children: ReactNode;
}

/** Чёрный экран с кнопками сверху. Нажатие мимо содержимого закрывает его. */
export function ViewerModal({ label, attachment, onClose, children }: Props) {
  const t = useT();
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
      <GestureHandlerRootView style={styles.viewer} accessibilityLabel={label}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        {children}
        <View style={[styles.actions, { top: insets.top + 8 }]}>
          {/* Неотправленное и так лежит на телефоне */}
          {attachment.url.startsWith('/') && (
            <IconButton
              icon="download"
              label={t('Скачать')}
              color="#ffffff"
              style={styles.button}
              onPress={() => download(attachment)}
            />
          )}
          <IconButton
            icon="close"
            label={t('Закрыть')}
            color="#ffffff"
            style={styles.button}
            onPress={onClose}
          />
        </View>
        <Toast />
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  viewer: { flex: 1, justifyContent: 'center', backgroundColor: '#000000eb' },
  actions: { position: 'absolute', right: 10, flexDirection: 'row', gap: 8 },
  button: { borderRadius: 22, backgroundColor: '#00000073' },
});
