import { usePeopleSearch } from '../../hooks/use-people-search';
import { useT } from '../../stores/settings-store';
import { Avatar } from '../ui/Avatar';
import { PeopleIcon, SearchIcon } from '../ui/icons';
import { SidebarEmpty } from './SidebarEmpty';

interface Props {
  query: string;
  onPicked: () => void;
}

export function PeopleList({ query, onPicked }: Props) {
  const t = useT();
  const { people, error, openDialog } = usePeopleSearch(query, onPicked);

  if (error) return <p className="hint">{error}</p>;
  if (!people) return <p className="hint">{t('Ищем…')}</p>;
  if (people.length === 0) {
    return query ? (
      <SidebarEmpty
        icon={<SearchIcon />}
        title={t('Никого не нашли')}
        text={t('По запросу «{query}» никого нет', { query })}
      />
    ) : (
      <SidebarEmpty
        icon={<PeopleIcon />}
        title={t('Здесь пока никого нет')}
        text={t(
          'Когда кто-нибудь ещё создаст аккаунт, вы сможете ему написать',
        )}
      />
    );
  }
  return (
    <div className="rows">
      <h2 className="rows-title">
        {query ? t('Найденные люди') : t('Кому написать')}
      </h2>
      {people.map((user) => (
        <button
          key={user.id}
          className="row"
          onClick={() => void openDialog(user)}
        >
          <Avatar user={user} />
          <span className="row-name">{user.displayName}</span>
          <span className="row-text">@{user.username}</span>
        </button>
      ))}
    </div>
  );
}
