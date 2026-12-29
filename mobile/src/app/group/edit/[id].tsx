import { useLocalSearchParams } from 'expo-router';
import { EditGroupScreen } from '@/screens/groups/EditGroupScreen';

export default function EditGroupRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditGroupScreen id={id} />;
}
