import { type CameraType, CameraView } from 'expo-camera';
import { useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  CIRCLE_BITS_PER_SECOND,
  CIRCLE_MAX_SECONDS,
} from '@/services/circle-recorder';
import { useT } from '@/stores/settings-store';
import { circle, rect } from '@/utils/svg-path';
import { Icon } from '../ui/icons';
import { ProgressRing } from '../ui/ProgressRing';

const BACKDROP = '#0b1219';

interface Props {
  seconds: number;
  facing: CameraType;
  /** null, если камера не включилась */
  onReady: (camera: CameraView | null) => void;
  onFlip: () => void;
}

/** Что сейчас снимает камера. Кольцо показывает, сколько времени прошло. */
export function CirclePreview({ seconds, facing, onReady, onFlip }: Props) {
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
          // Другая камера включается заново и снова сообщает, что готова
          key={facing}
          ref={camera}
          mode="video"
          facing={facing}
          mirror={facing === 'front'}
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
      {/* Кнопку записи держит другой палец, а второе касание Pressable не видит */}
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('Перевернуть камеру')}
        onAccessibilityTap={onFlip}
        onTouchEnd={onFlip}
        style={styles.flip}
      >
        <Icon name="flipCamera" size={26} color="#ffffff" />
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
  flip: {
    width: 56,
    height: 56,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: '#ffffff26',
  },
});
