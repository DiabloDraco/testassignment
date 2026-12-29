import {
  type Conversation,
  formatPresence,
  type Group,
  sortMembers,
  type User,
} from '@chat/shared';
import { useState } from 'react';
import { useOpenDialog } from '../../hooks/use-people-search';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { MenuButton } from '../settings/MenuButton';
import { Avatar } from '../ui/Avatar';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import {
  CloseIcon,
  PencilIcon,
  PlusIcon,
  SignOutIcon,
  TrashIcon,
} from '../ui/icons';
import { AddMembers } from './AddMembers';
import { GroupEditor } from './GroupEditor';
import { LeaveGroupDialog } from './LeaveGroupDialog';

interface Props {
  conversation: Conversation;
  group: Group;
  /** Перешли в диалог с участником */
  onClose: () => void;
}

/** Участники группы и всё, что с ней можно сделать. */
export function GroupInfo({ conversation, group, onClose }: Props) {
  const t = useT();
  const { client, me } = useChat();
  const { id } = conversation;
  const [dialog, setDialog] = useState<
    'add' | 'edit' | 'leave' | 'delete' | null
  >(null);
  const [excluded, setExcluded] = useState<User | null>(null);
  const { error, openDialog } = useOpenDialog(onClose);
  const isOwner = group.ownerId === me.id;
  const close = () => setDialog(null);

  return (
    <>
      <div className="group-actions">
        {isOwner && (
          <MenuButton
            icon={<PencilIcon />}
            label={t('Изменить группу')}
            onClick={() => setDialog('edit')}
          />
        )}
        <MenuButton
          icon={<PlusIcon />}
          label={t('Добавить участников')}
          onClick={() => setDialog('add')}
        />
        <MenuButton
          icon={<SignOutIcon />}
          label={t('Выйти из группы')}
          danger
          onClick={() => setDialog('leave')}
        />
        {isOwner && (
          <MenuButton
            icon={<TrashIcon />}
            label={t('Удалить группу')}
            danger
            onClick={() => setDialog('delete')}
          />
        )}
      </div>
      <section className="group-members" aria-label={t('Участники')}>
        <h3>{t('Участники')}</h3>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <ul>
          {sortMembers(group).map((member) => (
            <li key={member.id}>
              <button
                type="button"
                className="member"
                disabled={member.id === me.id}
                onClick={() => void openDialog(member)}
              >
                <Avatar user={member} />
                <span>{member.displayName}</span>
                <small>
                  {member.id === me.id ? t('Вы') : formatPresence(member)}
                </small>
              </button>
              {member.id === group.ownerId ? (
                <small>{t('создатель')}</small>
              ) : (
                isOwner && (
                  <button
                    type="button"
                    className="icon-button"
                    title={t('Исключить')}
                    aria-label={t('Исключить из группы: {name}', {
                      name: member.displayName,
                    })}
                    onClick={() => setExcluded(member)}
                  >
                    <CloseIcon />
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      </section>
      {dialog === 'add' && <AddMembers id={id} group={group} onClose={close} />}
      {dialog === 'edit' && (
        <GroupEditor conversation={conversation} onClose={close} />
      )}
      {dialog === 'leave' && (
        <LeaveGroupDialog conversation={conversation} onClose={close} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title={t('Удалить группу?')}
          text={t(
            'Группа и вся переписка исчезнут у всех участников, вернуть их будет нельзя.',
          )}
          action={t('Удалить')}
          onConfirm={() => client.removeGroup(id)}
          onClose={close}
        />
      )}
      {excluded && (
        <ConfirmDialog
          title={t('Исключить участника?')}
          text={t('{name} больше не увидит эту группу и переписку в ней.', {
            name: excluded.displayName,
          })}
          action={t('Исключить')}
          onConfirm={() => client.removeMember(id, excluded.id)}
          onClose={() => setExcluded(null)}
        />
      )}
    </>
  );
}
