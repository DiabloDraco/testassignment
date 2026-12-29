import type { Folder } from '@chat/shared';
import { useRouter } from 'expo-router';
import { MenuRow } from '@/components/settings/MenuRow';
import { Group, Hint, Panel } from '@/components/settings/Panel';
import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { countLabel } from '@/utils/count-label';

export function FoldersScreen() {
  const t = useT();
  const router = useRouter();
  const folders = useChatState((state) => state.folders);
  const conversations = useChatState((state) => state.conversations);
  // Удалённый диалог остаётся в папке на случай, если переписка начнётся снова
  const countIn = ({ conversationIds }: Folder) =>
    conversations?.filter(
      ({ id, saved }) => !saved && conversationIds.includes(id),
    ).length ?? conversationIds.length;
  const edit = (id: string) =>
    router.push({ pathname: '/settings/folders/[id]', params: { id } });

  return (
    <Panel title={t('Папки')}>
      <Hint>
        {t(
          'Разложите диалоги по папкам, например «Работа» и «Семья». Папки появятся рядом со списком, видите их только вы.',
        )}
      </Hint>
      <Group>
        <MenuRow
          icon="plus"
          label={t('Новая папка')}
          onPress={() => edit('new')}
        />
        {folders.map((folder) => (
          <MenuRow
            key={folder.id}
            icon="folder"
            label={folder.name}
            note={countLabel(countIn(folder))}
            onPress={() => edit(folder.id)}
          />
        ))}
      </Group>
    </Panel>
  );
}
