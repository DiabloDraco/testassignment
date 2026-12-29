import { useLocalSearchParams } from 'expo-router';
import { AddMembersScreen } from '@/screens/groups/AddMembersScreen';

export default function AddMembersRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AddMembersScreen id={id} />;
}
