import type { User } from '@chat/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePeople } from '@/hooks/use-people-search';
import { useT } from '@/stores/settings-store';
import { Hint } from '../settings/Panel';
import { Avatar } from '../ui/Avatar';
import { Option } from '../ui/Option';
import { SearchField } from '../ui/SearchField';

interface Props {
  chosen: User[];
  onChange: (chosen: User[]) => void;
  /** Кто уже в группе: их не предлагаем */
  members?: User[];
}

/** Поиск людей с отметками. Выбранные остаются в списке при любом запросе. */
export function MemberPicker({ chosen, onChange, members = [] }: Props) {
  const t = useT();
  const [query, setQuery] = useState('');
  const { people, error } = usePeople(query.trim());
  const skipped = new Set([...members, ...chosen].map(({ id }) => id));
  const found = people?.filter(({ id }) => !skipped.has(id));

  const option = (user: User, checked: boolean) => (
    <Option
      key={user.id}
      kind="checkbox"
      checked={checked}
      label={user.displayName}
      note={`@${user.username}`}
      leading={<Avatar user={user} size={40} showOnline />}
      onPress={() =>
        onChange(
          checked
            ? chosen.filter(({ id }) => id !== user.id)
            : [...chosen, user],
        )
      }
    />
  );

  const hint = () => {
    if (error) return error;
    if (!found) return t('Ищем…');
    if (found.length || chosen.length) return null;
    return people?.length
      ? t('Все, кого нашли, уже в группе')
      : t('Никого не нашли');
  };
  const note = hint();

  return (
    <>
      <View style={styles.search}>
        <SearchField value={query} onChangeText={setQuery} />
      </View>
      <View style={styles.people}>
        {chosen.map((user) => option(user, true))}
        {found?.map((user) => option(user, false))}
      </View>
      {note && <Hint>{note}</Hint>}
    </>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', paddingHorizontal: 14, paddingBottom: 6 },
  people: { paddingHorizontal: 20 },
});
