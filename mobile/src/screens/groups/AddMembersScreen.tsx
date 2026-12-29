import type { User } from '@chat/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { MemberPicker } from '@/components/groups/MemberPicker';
import { Panel } from '@/components/settings/Panel';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { useAction } from '@/hooks/use-action';
import { useChat, useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';

export function AddMembersScreen({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const { client } = useChat();
  const group = useChatState(
    (state) => state.conversations?.find((c) => c.id === id)?.group,
  );
  const [chosen, setChosen] = useState<User[]>([]);
  const { busy, error, run } = useAction();

  const add = async () => {
    const userIds = chosen.map((user) => user.id);
    if (await run(() => client.addMembers(id, userIds))) router.back();
  };

  return (
    <Panel
      title={t('Добавить участников')}
      footer={
        <>
          <ErrorText error={error} />
          <Button
            kind="primary"
            title={busy ? t('Подождите…') : t('Добавить')}
            disabled={busy || !chosen.length}
            onPress={() => void add()}
          />
        </>
      }
    >
      <MemberPicker
        chosen={chosen}
        onChange={setChosen}
        members={group?.members}
      />
    </Panel>
  );
}
