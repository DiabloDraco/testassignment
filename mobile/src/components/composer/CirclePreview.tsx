import { CameraView } from 'expo-camera';
import { useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  CIRCLE_BITS_PER_SECOND,
  CIRCLE_MAX_SECONDS,
} from '@/services/circle-recorder';
import { useT } from '@/stores/settings-store';
import { circle, rect } from '@/utils/svg-path';
import { ProgressRing } from '../ui/ProgressRing';

const BACKDROP = '#0b1219';

interface Props {
  seconds: number;
  /** null, если камера не включилась */
  onReady: (camera: CameraView | null) => void;
}

/** Что сейчас снимает камера. Кольцо показывает, сколько времени прошло. */
export function CirclePreview({ seconds, onReady }: Props) {
  const t = useT();
  const camera = useRef<CameraView>(null);
  const size = Math.min(320, useWindowDimensions().width - 48);
  return (
    <View style={styles.overlay}>
      <View
        accessible
        accessibilityLabel={t('Изображение с камеры')}
        style={{ width: size, height: size }}
      >
        <CameraView
          ref={camera}
          mode="video"
          facing="front"
          mirror
          videoQuality="480p"
          videoBitrate={CIRCLE_BITS_PER_SECOND}
          onCameraReady={() => onReady(camera.current)}
          onMountError={() => onReady(null)}
          style={StyleSheet.absoluteFill}
        />
        {/* Поверхность камеры не скругляется: углы закрываем цветом фона */}
        <Svg
          width={size}
          height={size}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        >
          <Path
            d={
              rect(-1, -1, size + 2, size + 2, 0) +
              circle(size / 2, size / 2, size / 2)
            }
            fill={BACKDROP}
            fillRule="evenodd"
          />
        </Svg>
        <ProgressRing
          size={size}
          progress={seconds / CIRCLE_MAX_SECONDS}
          width={4}
          inset={2}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
    backgroundColor: BACKDROP,
  },
});
