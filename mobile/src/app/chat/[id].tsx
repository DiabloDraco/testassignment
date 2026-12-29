import { useLocalSearchParams } from 'expo-router';
import { ThreadScreen } from '@/screens/ThreadScreen';

export default function ThreadRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // key: другой диалог начинает с чистого состояния
  return <ThreadScreen key={id} id={id} />;
}
