import { useLocalSearchParams } from 'expo-router';
import { PeerProfileScreen } from '@/screens/PeerProfileScreen';

export default function ProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // key: другой профиль начинает с чистого состояния
  return <PeerProfileScreen key={id} id={id} />;
}
