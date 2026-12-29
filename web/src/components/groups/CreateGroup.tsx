import { MAX_GROUP_NAME, type User } from '@chat/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { TextField } from '../ui/TextField';
import { GroupDialog } from './GroupDialog';
import { MemberPicker } from './MemberPicker';

export function CreateGroup({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { client } = useChat();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<User[]>([]);

  const create = async () => {
    const userIds = chosen.map(({ id }) => id);
    const id = await client.createGroup(name.trim(), userIds);
    await navigate(`/c/${id}`);
  };

  return (
    <GroupDialog
      title={t('Новая группа')}
      action={t('Создать группу')}
      ready={name.trim() !== '' && chosen.length > 0}
      onSubmit={create}
      onClose={onClose}
    >
      <TextField
        label={t('Название группы')}
        hint={
          chosen.length
            ? t('Выбрано: {count}', { count: chosen.length })
            : t('Выберите участников')
        }
        value={name}
        maxLength={MAX_GROUP_NAME}
        autoComplete="off"
        required
        data-autofocus
        onChange={(event) => setName(event.target.value)}
      />
      <MemberPicker chosen={chosen} onChange={setChosen} />
    </GroupDialog>
  );
}
