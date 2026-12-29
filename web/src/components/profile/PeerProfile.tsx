import {
  type AttachmentGroup,
  chatName,
  type Conversation,
} from '@chat/shared';
import { useState } from 'react';
import { useT } from '../../stores/settings-store';
import { PeerStatus } from '../thread/PeerStatus';
import { ConversationAvatar } from '../ui/ConversationAvatar';
import { CloseIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { GroupInfo } from '../groups/GroupInfo';
import { SharedAttachments } from './SharedAttachments';

interface Props {
  conversation: Conversation;
  onClose: () => void;
}

/** Кто собеседник или участники группы и чем обменивались в этом диалоге. */
export function PeerProfile({ conversation, onClose }: Props) {
  const t = useT();
  const { saved, peer } = conversation;
  const [group, setGroup] = useState<AttachmentGroup>('media');
  const tabs: [AttachmentGroup, string][] = [
    ['media', t('Медиа')],
    ['files', t('Файлы')],
    ['voice', t('Голосовые')],
  ];

  return (
    <Modal
      className="settings peer-profile"
      label={chatName(conversation)}
      onClose={onClose}
    >
      <header className="panel-head">
        <h2>{saved ? t('Избранное') : t('Информация')}</h2>
      </header>
      <div className="panel-body">
        <div className="profile-card">
          <ConversationAvatar
            conversation={{ ...conversation, peer: { ...peer, online: false } }}
          />
          <strong>{chatName(conversation)}</strong>
          <PeerStatus conversation={conversation} />
        </div>
        {conversation.group && (
          <GroupInfo
            conversation={conversation}
            group={conversation.group}
            onClose={onClose}
          />
        )}
        {!saved && !conversation.group && (
          <dl className="peer-info">
            <dt>{t('Логин')}</dt>
            <dd>@{peer.username}</dd>
          </dl>
        )}
        <div className="peer-tabs" role="group" aria-label={t('Вложения')}>
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === group}
              onClick={() => setGroup(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <SharedAttachments
          key={group}
          conversation={conversation}
          group={group}
        />
      </div>
      <button
        type="button"
        className="icon-button settings-close"
        aria-label={t('Закрыть')}
        data-autofocus
        onClick={onClose}
      >
        <CloseIcon />
      </button>
    </Modal>
  );
}
