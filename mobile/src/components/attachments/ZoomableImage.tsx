import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

interface Props {
  source: ImageSource;
  label: string;
}

/** Фото, которое увеличивают двумя пальцами или двойным нажатием. */
export function ZoomableImage({ source, label }: Props) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0 });

  /** Дальше края увеличенное фото не уезжает */
  const clamp = (value: number, side: number) => {
    'worklet';
    const limit = (side * (scale.value - 1)) / 2;
    return Math.min(limit, Math.max(-limit, value));
  };

  const remember = () => {
    'worklet';
    start.value = { scale: scale.value, x: x.value, y: y.value };
  };

  const pinch = Gesture.Pinch()
    .onStart(remember)
    .onUpdate((event) => {
      scale.value = Math.min(
        MAX_SCALE,
        Math.max(1, start.value.scale * event.scale),
      );
      x.value = clamp(x.value, width);
      y.value = clamp(y.value, height);
    });

  const pan = Gesture.Pan()
    .onStart(remember)
    .onUpdate((event) => {
      x.value = clamp(start.value.x + event.translationX, width);
      y.value = clamp(start.value.y + event.translationY, height);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.value = withTiming(scale.value > 1 ? 1 : DOUBLE_TAP_SCALE);
      x.value = withTiming(0);
      y.value = withTiming(0);
    });

  const zoomed = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
      <Animated.View style={[StyleSheet.absoluteFill, zoomed]}>
        <Image
          source={source}
          contentFit="contain"
          accessibilityLabel={label}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </GestureDetector>
  );
}
