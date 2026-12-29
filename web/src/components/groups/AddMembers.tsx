import type { Group, User } from '@chat/shared';
import { useState } from 'react';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { GroupDialog } from './GroupDialog';
import { MemberPicker } from './MemberPicker';

interface Props {
  id: string;
  group: Group;
  onClose: () => void;
}

export function AddMembers({ id, group, onClose }: Props) {
  const t = useT();
  const { client } = useChat();
  const [chosen, setChosen] = useState<User[]>([]);

  return (
    <GroupDialog
      title={t('Добавить участников')}
      action={t('Добавить')}
      ready={chosen.length > 0}
      onSubmit={() =>
        client.addMembers(
          id,
          chosen.map((user) => user.id),
        )
      }
      onClose={onClose}
    >
      <MemberPicker
        chosen={chosen}
        onChange={setChosen}
        members={group.members}
      />
    </GroupDialog>
  );
}
