import { useLocalSearchParams } from 'expo-router';
import { FolderScreen } from '@/screens/settings/FolderScreen';

export default function FolderRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // key: другой выбор папки начинает с чистого состояния
  return <FolderScreen key={id} id={id} />;
}
