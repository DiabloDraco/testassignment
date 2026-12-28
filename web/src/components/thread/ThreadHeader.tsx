import { chatName, type Conversation } from '@chat/shared';
import { Link } from 'react-router';
import { useT } from '../../stores/settings-store';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { BackIcon } from '../ui/icons';
import { PeerStatus } from './PeerStatus';

export function ThreadHeader({
  conversation,
  onProfile,
}: {
  conversation?: Conversation;
  onProfile: () => void;
}) {
  const t = useT();
  return (
    <header className="thread-head">
      <Link className="back" to="/" aria-label={t('К списку диалогов')}>
        <BackIcon />
      </Link>
      {conversation && (
        <div className="thread-peer">
          <ConversationAvatar conversation={conversation} />
          <div>
            <h1>
              {/* Нажать можно на всю область: кнопку растягивает ::after */}
              <button type="button" aria-haspopup="dialog" onClick={onProfile}>
                {chatName(conversation)}
              </button>
            </h1>
            <PeerStatus conversation={conversation} />
          </div>
        </div>
      )}
    </header>
  );
}
