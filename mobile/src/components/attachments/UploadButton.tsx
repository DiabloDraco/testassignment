import { Pressable, StyleSheet } from 'react-native';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Icon } from '../ui/icons';
import { ProgressRing } from '../ui/ProgressRing';

const SIZE = 46;

interface Props {
  /** От 0 до 1 */
  progress: number;
  /** Лежит поверх фото или видео */
  shaded?: boolean;
  onCancel: () => void;
}

/** Кольцо загрузки. Нажатие отменяет отправку. */
export function UploadButton({ progress, shaded, onCancel }: Props) {
  const t = useT();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Отменить отправку, загружено {percent}%', {
        percent: Math.round(progress * 100),
      })}
      // Файл уже на сервере, сообщение вот-вот уйдёт: отменять поздно
      disabled={progress >= 1}
      onPress={onCancel}
      style={[
        styles.upload,
        { backgroundColor: shaded ? '#00000073' : colors.blue },
      ]}
    >
      <Icon name="close" size={20} color="#ffffff" />
      <ProgressRing size={SIZE} progress={Math.max(0.03, progress)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  upload: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZE / 2,
  },
});
