import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const SLIDE_MS = 140;
/** Быстрое движение листает, даже если палец прошёл мало */
const FAST = 500;

interface Props {
  /** Нет: дальше листать некуда */
  onNext?: () => void;
  onPrevious?: () => void;
  /** Потянули вправо на самой первой странице */
  onEdge: () => void;
  children: ReactNode;
}

/** Страница, которую листают пальцем вбок. */
export function SwipePages({ onNext, onPrevious, onEdge, children }: Props) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const turning = useSharedValue(false);
  const edgeOpened = useSharedValue(false);

  const turn = (direction: 1 | -1, change: () => void) => {
    turning.value = true;
    x.value = withTiming(direction * width, { duration: SLIDE_MS });
    // Страницу меняем, пока её не видно, и новая выезжает с другой стороны
    setTimeout(() => {
      change();
      x.value = -direction * width;
      requestAnimationFrame(() => {
        x.value = withTiming(0, { duration: SLIDE_MS });
        turning.value = false;
      });
    }, SLIDE_MS);
  };

  const pan = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .failOffsetY([-15, 15])
    .onStart(() => {
      edgeOpened.value = false;
    })
    .onUpdate(({ translationX }) => {
      if (turning.value || edgeOpened.value) return;
      if (translationX > 0 && !onPrevious) {
        edgeOpened.value = true;
        onEdge();
        return;
      }
      const allowed = translationX > 0 ? onPrevious : onNext;
      x.value = allowed ? translationX : 0;
    })
    .onEnd(({ translationX, velocityX }) => {
      if (turning.value || edgeOpened.value) return;
      const change = translationX > 0 ? onPrevious : onNext;
      const far = Math.abs(translationX) > width / 3;
      const fast =
        Math.abs(velocityX) > FAST && velocityX > 0 === translationX > 0;
      if (change && (far || fast)) turn(translationX > 0 ? 1 : -1, change);
      else x.value = withTiming(0, { duration: SLIDE_MS });
    });

  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.pages}>
        <Animated.View style={[styles.pages, moved]}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1, overflow: 'hidden' },
});
