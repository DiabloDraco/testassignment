import {
  type Conversation,
  type Group,
  sortMembers,
  type User,
} from '@chat/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useOpenDialog } from '@/hooks/use-people-search';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { MenuRow } from '../settings/MenuRow';
import { Group as Section } from '../settings/Panel';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ErrorText } from '../ui/ErrorText';
import { LeaveGroupDialog } from './LeaveGroupDialog';
import { MemberRow } from './MemberRow';

interface Props {
  conversation: Conversation;
  group: Group;
}

/** Участники группы и всё, что с ней можно сделать. */
export function GroupInfo({ conversation, group }: Props) {
  const t = useT();
  const colors = useColors();
  const router = useRouter();
  const { client, me } = useChat();
  const { id } = conversation;
  const [dialog, setDialog] = useState<'leave' | 'delete' | null>(null);
  const [excluded, setExcluded] = useState<User | null>(null);
  const { error, openDialog } = useOpenDialog();
  const isOwner = group.ownerId === me.id;
  const close = () => setDialog(null);

  return (
    <View style={[styles.info, { borderTopColor: colors.line }]}>
      <Section>
        {isOwner && (
          <MenuRow
            icon="pencil"
            label={t('Изменить группу')}
            onPress={() =>
              router.push({ pathname: '/group/edit/[id]', params: { id } })
            }
          />
        )}
        <MenuRow
          icon="plus"
          label={t('Добавить участников')}
          onPress={() =>
            router.push({ pathname: '/group/add/[id]', params: { id } })
          }
        />
        <MenuRow
          icon="signOut"
          label={t('Выйти из группы')}
          danger
          onPress={() => setDialog('leave')}
        />
        {isOwner && (
          <MenuRow
            icon="trash"
            label={t('Удалить группу')}
            danger
            onPress={() => setDialog('delete')}
          />
        )}
      </Section>
      <Section title={t('Участники')}>
        <ErrorText error={error} />
        {sortMembers(group).map((member) => (
          <MemberRow
            key={member.id}
            member={member}
            isMe={member.id === me.id}
            isOwner={member.id === group.ownerId}
            onPress={() => void openDialog(member)}
            onExclude={
              isOwner && member.id !== me.id
                ? () => setExcluded(member)
                : undefined
            }
          />
        ))}
      </Section>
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
    </View>
  );
}

const styles = StyleSheet.create({
  info: { borderTopWidth: StyleSheet.hairlineWidth },
});
