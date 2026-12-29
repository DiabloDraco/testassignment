import type { User } from '@chat/shared';
import { useState } from 'react';
import { usePeople } from '../../hooks/use-people-search';
import { useT } from '../../stores/settings-store';
import { SearchField } from '../sidebar/SearchField';
import { Avatar } from '../ui/Avatar';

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
    <label key={user.id} className="option">
      <input
        type="checkbox"
        checked={checked}
        onChange={() =>
          onChange(
            checked
              ? chosen.filter(({ id }) => id !== user.id)
              : [...chosen, user],
          )
        }
      />
      <Avatar user={user} />
      <span>{user.displayName}</span>
      <small>@{user.username}</small>
    </label>
  );

  return (
    <>
      <div className="chooser-search">
        <SearchField value={query} onChange={setQuery} />
      </div>
      <div className="rows">
        {chosen.map((user) => option(user, true))}
        {found?.map((user) => option(user, false))}
        {error ? (
          <p className="hint">{error}</p>
        ) : !found ? (
          <p className="hint">{t('Ищем…')}</p>
        ) : (
          !found.length &&
          !chosen.length && (
            <p className="hint">
              {people?.length
                ? t('Все, кого нашли, уже в группе')
                : t('Никого не нашли')}
            </p>
          )
        )}
      </div>
    </>
  );
}
