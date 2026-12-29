import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toast } from '@/components/ui/Toast';
import { ChatProvider } from '@/stores/ChatProvider';
import { useAppFont } from '@/hooks/use-app-font';
import { useSession } from '@/stores/session-store';
import { useDarkTheme } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';

export default function RootLayout() {
  const session = useSession();
  const colors = useColors();
  const dark = useDarkTheme();
  const fontReady = useAppFont();

  if (!fontReady) return null;

  const stack = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="index" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="profile/[id]" />
        <Stack.Screen name="group/new" />
        <Stack.Screen name="group/add/[id]" />
        <Stack.Screen name="group/edit/[id]" />
        <Stack.Screen name="settings" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );

  return (
    <GestureHandlerRootView>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {session ? (
        <ChatProvider key={session.token} session={session}>
          {stack}
        </ChatProvider>
      ) : (
        stack
      )}
      <Toast />
    </GestureHandlerRootView>
  );
}
