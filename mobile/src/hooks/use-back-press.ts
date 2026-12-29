import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';

/** Кнопка «назад», пока enabled: сначала закрывает то, что открыто на экране. */
export function useBackPress(enabled: boolean, onBack: () => void): void {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          onBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [enabled, onBack]),
  );
}
