import type { User } from '@chat/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Avatar } from './Avatar';
import { Icon } from './icons';

interface Props {
  user: User;
  disabled: boolean;
  onPress: () => void;
}

/** Круг с фото: нажатие открывает выбор нового. */
export function AvatarButton({ user, disabled, onPress }: Props) {
  const t = useT();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Загрузить фото')}
      disabled={disabled}
      style={styles.photo}
      onPress={onPress}
    >
      <Avatar user={user} size={120} />
      <View
        style={[
          styles.camera,
          { backgroundColor: colors.blue, borderColor: colors.paper },
        ]}
      >
        <Icon name="camera" size={20} color="#ffffff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  photo: { alignSelf: 'center', marginTop: 16, marginBottom: 8 },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderRadius: 20,
  },
});
