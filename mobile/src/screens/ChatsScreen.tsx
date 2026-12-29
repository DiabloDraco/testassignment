import { useCallback, useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConnectionNotice } from '@/components/chats/ConnectionNotice';
import { ConversationList } from '@/components/chats/ConversationList';
import { MainMenu } from '@/components/chats/MainMenu';
import { PeopleList } from '@/components/chats/PeopleList';
import { FolderTabs } from '@/components/folders/FolderTabs';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import { SwipePages } from '@/components/ui/SwipePages';
import { useBackPress } from '@/hooks/use-back-press';
import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';

export function ChatsScreen() {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [folderId, setFolderId] = useState<string | null>(null);
  const field = useRef<TextInputInstance>(null);

  // Папку могли удалить на другом устройстве: тогда показываем все диалоги
  const folder = useChatState((state) =>
    state.folders.find(({ id }) => id === folderId),
  );
  const folders = useChatState((state) => state.folders);
  const noDialogs = useChatState((state) =>
    Boolean(state.conversations?.every(({ saved }) => saved)),
  );

  const stopSearch = useCallback(() => {
    field.current?.blur();
    setQuery('');
    setSearching(false);
  }, []);
  useBackPress(searching, stopSearch);

  // Страницы идут как вкладки: сначала «Все», за ними папки
  const pages = [null, ...folders.map(({ id }) => id)];
  const page = pages.indexOf(folder?.id ?? null);
  const openPage = (index: number) =>
    index >= 0 && index < pages.length
      ? () => setFolderId(pages[index] ?? null)
      : undefined;
  const people = <PeopleList query={query.trim()} onPicked={stopSearch} />;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.head}>
        <IconButton
          icon={searching ? 'back' : 'menu'}
          label={searching ? t('Назад') : t('Меню')}
          color={searching ? colors.text : undefined}
          onPress={searching ? stopSearch : () => setMenuOpen(true)}
        />
        <SearchField
          ref={field}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setSearching(true)}
        />
      </View>
      <ConnectionNotice />
      {!searching && (
        <FolderTabs activeId={folder?.id ?? null} onChange={setFolderId} />
      )}
      {searching ? (
        people
      ) : (
        <SwipePages
          onNext={openPage(page + 1)}
          onPrevious={openPage(page - 1)}
          onEdge={() => setMenuOpen(true)}
        >
          {noDialogs && !folder ? (
            people
          ) : (
            <ConversationList key={folder?.id} folder={folder} />
          )}
        </SwipePages>
      )}
      {menuOpen && <MainMenu onClose={() => setMenuOpen(false)} />}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.paper },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 7,
  },
}));
