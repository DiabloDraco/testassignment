import type { Conversation } from '@chat/shared';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface Props {
  conversation: Conversation;
  onClose: () => void;
}

export function LeaveGroupDialog({ conversation, onClose }: Props) {
  const t = useT();
  const { client, me } = useChat();
  const { id, group } = conversation;
  const text = [
    t(
      'Группа исчезнет из вашего списка. Вернуться можно, только если вас снова добавят.',
    ),
  ];
  if (group?.ownerId === me.id && group.members.length > 1) {
    text.push(t('Управлять группой станет другой участник.'));
  }

  return (
    <ConfirmDialog
      title={t('Выйти из группы?')}
      text={text.join(' ')}
      action={t('Выйти')}
      onConfirm={() => client.leaveGroup(id)}
      onClose={onClose}
    />
  );
}
