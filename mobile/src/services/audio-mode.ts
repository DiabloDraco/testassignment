import { setAudioModeAsync } from 'expo-audio';

/**
 * Обычное прослушивание. playsInSilentMode нужно называть каждый раз: без него
 * iPhone глушит голосовые, когда на нём включён беззвучный режим.
 */
export const listenMode = () =>
  setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(
    // Не переключилось: пусть играет как есть
    () => undefined,
  );

export const recordMode = () =>
  setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
