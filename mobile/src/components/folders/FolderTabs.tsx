import type { Folder } from '@chat/shared';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useOpenSaved } from '@/hooks/use-open-saved';
import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { createStyles } from '@/theme/use-theme';
import { Tab } from '../ui/Tab';

interface Props {
  activeId: string | null;
  onChange: (id: string | null) => void;
}

/** «Избранное» всегда первое, за ним все диалоги и папки. */
export function FolderTabs({ activeId, onChange }: Props) {
  const t = useT();
  const styles = useStyles();
  const folders = useChatState((state) => state.folders);
  const saved = useOpenSaved();

  return (
    <View style={styles.tabs}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        accessibilityLabel={t('Папки')}
        contentContainerStyle={styles.content}
      >
        <Tab
          icon="bookmark"
          label={t('Избранное')}
          active={false}
          disabled={saved.busy}
          onPress={() => void saved.open()}
        />
        <Tab
          label={t('Все')}
          active={activeId === null}
          onPress={() => onChange(null)}
        />
        {folders.map((folder) => (
          <FolderTab
            key={folder.id}
            folder={folder}
            active={folder.id === activeId}
            onSelect={() => onChange(folder.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

interface TabProps {
  folder: Folder;
  active: boolean;
  onSelect: () => void;
}

function FolderTab({ folder, active, onSelect }: TabProps) {
  const t = useT();
  const count = useChatState(
    (state) =>
      state.conversations?.filter(
        (c) => c.unreadCount > 0 && folder.conversationIds.includes(c.id),
      ).length ?? 0,
  );
  return (
    <Tab
      label={folder.name}
      active={active}
      unread={{ count, label: t('С непрочитанными: {count}', { count }) }}
      onPress={onSelect}
    />
  );
}

const useStyles = createStyles((colors) => ({
  tabs: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  content: { paddingHorizontal: 4 },
}));
