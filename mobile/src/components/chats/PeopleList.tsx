import { FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePeopleSearch } from '@/hooks/use-people-search';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Avatar } from '../ui/Avatar';
import { EmptyState } from '../ui/EmptyState';
import { Label } from '../ui/Label';
import { Row } from '../ui/Row';

interface Props {
  query: string;
  onPicked: () => void;
}

export function PeopleList({ query, onPicked }: Props) {
  const t = useT();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { people, error, openDialog } = usePeopleSearch(query, onPicked);

  if (error) return <EmptyState text={error} />;
  if (!people) return <EmptyState text={t('Ищем…')} />;
  if (people.length === 0) {
    return query ? (
      <EmptyState
        icon="search"
        title={t('Никого не нашли')}
        text={t('По запросу «{query}» никого нет', { query })}
      />
    ) : (
      <EmptyState
        icon="people"
        title={t('Здесь пока никого нет')}
        text={t(
          'Когда кто-нибудь ещё создаст аккаунт, вы сможете ему написать',
        )}
      />
    );
  }
  return (
    <FlatList
      data={people}
      keyExtractor={({ id }) => id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: insets.bottom }}
      ListHeaderComponent={
        <Label
          size={14}
          weight="600"
          color={colors.accent}
          accessibilityRole="header"
          style={styles.title}
        >
          {query ? t('Найденные люди') : t('Кому написать')}
        </Label>
      }
      renderItem={({ item }) => (
        <Row
          avatar={<Avatar user={item} showOnline />}
          title={item.displayName}
          text={`@${item.username}`}
          onPress={() => void openDialog(item)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
});
