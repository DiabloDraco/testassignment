import { initials, type User } from '@chat/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { avatarUri } from '@/services/attachment-source';
import { useColors } from '@/theme/use-theme';
import { avatarColor } from '@/utils/avatar-color';
import { Label } from './Label';

interface Props {
  user: User;
  size?: number;
  /** Точка «в сети» */
  showOnline?: boolean;
}

export function Avatar({ user, size = 54, showOnline = false }: Props) {
  const colors = useColors();
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View importantForAccessibility="no-hide-descendants" style={round}>
      <LinearGradient
        colors={avatarColor(user.id)}
        style={[styles.fill, round]}
      >
        <Label
          size={size * 0.37}
          weight="600"
          color="#ffffff"
          maxFontSizeMultiplier={1}
        >
          {initials(user.displayName)}
        </Label>
      </LinearGradient>
      {user.avatarUrl && (
        <Image
          source={avatarUri(user.avatarUrl)}
          contentFit="cover"
          transition={100}
          style={[StyleSheet.absoluteFill, round]}
        />
      )}
      {showOnline && user.online && (
        <View
          style={[
            styles.dot,
            { backgroundColor: colors.online, borderColor: colors.paper },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
});
