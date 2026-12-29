import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { Onest_700Bold } from '@expo-google-fonts/onest/700Bold';
import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import { Platform } from 'react-native';
import { FONT } from '@/components/ui/Label';

function fontFiles(): Record<string, number> {
  // iOS сам собирает файлы в семейство Onest и понимает fontWeight
  if (Platform.OS === 'ios')
    return {
      Onest_400Regular,
      Onest_500Medium,
      Onest_600SemiBold,
      Onest_700Bold,
    };
  // В сборке под Android шрифт уже внутри приложения (app.json)
  return isRunningInExpoGo() ? { [FONT]: Onest_400Regular } : {};
}

const FONTS = fontFiles();

/** false, пока шрифт грузится. Не загрузился: покажем системный. */
export function useAppFont(): boolean {
  const [loaded, error] = useFonts(FONTS);
  return loaded || error !== null;
}
