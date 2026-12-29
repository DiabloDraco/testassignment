import { type Href, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOpenSaved } from '@/hooks/use-open-saved';
import { useChat } from '@/stores/chat-store';
import { signOut } from '@/stores/session-store';
import { changeSettings, useDarkTheme, useT } from '@/stores/settings-store';
import { createStyles } from '@/theme/use-theme';
import { MenuRow } from '../settings/MenuRow';
import { Avatar } from '../ui/Avatar';
import { Label } from '../ui/Label';

const SLIDE_MS = 200;

/** Панель, которая выезжает слева. Открыта, пока смонтирована. */
export function MainMenu({ onClose }: { onClose: () => void }) {
  const t = useT();
  const styles = useStyles();
  const { me } = useChat();
  const router = useRouter();
  const saved = useOpenSaved();
  const dark = useDarkTheme();
  const insets = useSafeAreaInsets();
  const width = Math.min(320, useWindowDimensions().width * 0.82);
  const [shown] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: SLIDE_MS,
      useNativeDriver: true,
    }).start();
  }, [shown]);

  const close = () =>
    Animated.timing(shown, {
      toValue: 0,
      duration: SLIDE_MS,
      useNativeDriver: true,
    }).start(onClose);

  // Закрывается тем же движением, которым открылась, только в другую сторону
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX(-20)
    .failOffsetY([-15, 15])
    .onStart(() => close());

  const go = (href: Href) => {
    onClose();
    router.push(href);
  };

  const openSaved = async () => {
    await saved.open();
    // Если не вышло, сообщение об этом появится на экране под панелью
    onClose();
  };

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <GestureHandlerRootView>
        <GestureDetector gesture={swipe}>
          <View style={StyleSheet.absoluteFill}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.shade,
                { opacity: shown },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Закрыть')}
                style={StyleSheet.absoluteFill}
                onPress={close}
              />
            </Animated.View>
            <Animated.View
              accessibilityViewIsModal
              style={[
                styles.drawer,
                {
                  width,
                  transform: [
                    {
                      translateX: shown.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-width, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <ScrollView
                contentContainerStyle={{
                  flexGrow: 1,
                  paddingTop: insets.top,
                  paddingBottom: insets.bottom + 8,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  style={styles.profile}
                  onPress={() => go('/settings/profile')}
                >
                  <Avatar user={me} size={64} />
                  <Label size={18} weight="600" style={styles.name}>
                    {me.displayName}
                  </Label>
                  <Label size={14} style={styles.login}>
                    @{me.username}
                  </Label>
                </Pressable>
                <MenuRow
                  icon="bookmark"
                  label={t('Избранное')}
                  disabled={saved.busy}
                  onPress={() => void openSaved()}
                />
                <MenuRow
                  icon="people"
                  label={t('Новая группа')}
                  onPress={() => go('/group/new')}
                />
                <MenuRow
                  icon="pencil"
                  label={t('Мой профиль')}
                  onPress={() => go('/settings/profile')}
                />
                <MenuRow
                  icon="folder"
                  label={t('Папки с диалогами')}
                  onPress={() => go('/settings/folders')}
                />
                <MenuRow
                  icon="settings"
                  label={t('Настройки')}
                  onPress={() => go('/settings')}
                />
                <MenuRow
                  icon="moon"
                  label={t('Ночной режим')}
                  checked={dark}
                  onPress={() =>
                    changeSettings({ theme: dark ? 'light' : 'dark' })
                  }
                />
                <View style={styles.gap} />
                <MenuRow
                  icon="signOut"
                  label={t('Выйти')}
                  danger
                  onPress={signOut}
                />
              </ScrollView>
            </Animated.View>
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = createStyles((colors) => ({
  shade: { backgroundColor: colors.shade },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.paper,
  },
  profile: {
    marginBottom: 8,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  name: { marginTop: 12 },
  login: { marginTop: 3, color: colors.hint },
  gap: { flexGrow: 1 },
}));
