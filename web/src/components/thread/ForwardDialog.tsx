import { membersText, type Message } from '@chat/shared';
import { useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { usePeople } from '../../hooks/use-people-search';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { SearchField } from '../sidebar/SearchField';
import { Avatar } from '../ui/Avatar';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { BookmarkIcon, CloseIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';

interface Props {
  message: Message;
  /** Имя того, кому переслали */
  onDone: (name: string) => void;
  onClose: () => void;
}

/** Выбор чата: свои диалоги, а при поиске ещё и люди, с которыми их не было. */
export function ForwardDialog({ message, onDone, onClose }: Props) {
  const t = useT();
  const { client } = useChat();
  const conversations = useChatState((state) => state.conversations) ?? [];
  const [query, setQuery] = useState('');
  const { people } = usePeople(query.trim());
  const { busy, error, run } = useAction();

  const wanted = query.trim().toLowerCase();
  const matches = (...names: string[]) =>
    names.some((name) => name.toLowerCase().includes(wanted));
  const chats = conversations.filter(
    ({ saved, peer }) => !saved && matches(peer.displayName, peer.username),
  );
  const known = new Set(conversations.map(({ peer }) => peer.id));
  const strangers = (people ?? []).filter(({ id }) => !known.has(id));
  const showSaved = matches(t('Избранное'));

  const forward = async (name: string, target: () => Promise<string>) => {
    const sent = await run(async () =>
      client.forwardMessage(message.id, await target()),
    );
    if (sent) onDone(name);
  };

  return (
    <Modal className="chooser" label={t('Переслать')} onClose={onClose}>
      <header className="chooser-head">
        <h2>{t('Переслать')}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('Закрыть')}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </header>
      <div className="chooser-search">
        <SearchField value={query} onChange={setQuery} autoFocus />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="rows">
        {showSaved && (
          <button
            className="row"
            disabled={busy}
            onClick={() => void forward(t('Избранное'), client.openSaved)}
          >
            <span className="avatar saved" aria-hidden="true">
              <BookmarkIcon />
            </span>
            <span className="row-name">{t('Избранное')}</span>
            <span className="row-text">{t('Сохранить у себя')}</span>
          </button>
        )}
        {chats.map((conversation) => (
          <button
            key={conversation.id}
            className="row"
            disabled={busy}
            onClick={() =>
              void forward(
                conversation.peer.displayName,
                async () => conversation.id,
              )
            }
          >
            <ConversationAvatar conversation={conversation} />
            <span className="row-name">{conversation.peer.displayName}</span>
            <span className="row-text">
              {conversation.group
                ? membersText(conversation.group)
                : `@${conversation.peer.username}`}
            </span>
          </button>
        ))}
        {strangers.length > 0 && (
          <h2 className="rows-title">{t('Другие люди')}</h2>
        )}
        {strangers.map((user) => (
          <button
            key={user.id}
            className="row"
            disabled={busy}
            onClick={() =>
              void forward(user.displayName, () => client.openDirect(user.id))
            }
          >
            <Avatar user={user} />
            <span className="row-name">{user.displayName}</span>
            <span className="row-text">@{user.username}</span>
          </button>
        ))}
        {!showSaved && !chats.length && people && !strangers.length && (
          <p className="hint">{t('Никого не нашли')}</p>
        )}
      </div>
    </Modal>
  );
}
