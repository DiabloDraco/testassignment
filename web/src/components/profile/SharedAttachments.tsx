import type { AttachmentGroup, Conversation } from '@chat/shared';
import { useSharedAttachments } from '../../hooks/use-shared-attachments';
import { useT } from '../../stores/settings-store';
import { MediaAttachment } from '../attachments/MediaAttachment';
import { SharedRow } from './SharedRow';

interface Props {
  conversation: Conversation;
  group: AttachmentGroup;
}

/** Одна вкладка профиля: плитка с фото и видео или список остального. */
export function SharedAttachments({ conversation, group }: Props) {
  const t = useT();
  const { items, hasMore, loading, error, loadMore } = useSharedAttachments(
    conversation.id,
    group,
  );
  const empty = {
    media: t('Фото и видео пока нет'),
    files: t('Файлов пока нет'),
    voice: t('Голосовых и кружков пока нет'),
  }[group];

  return (
    <div className="shared">
      {group === 'media' ? (
        <div className="shared-grid">
          {items.map(({ id, attachment }) => (
            <MediaAttachment
              key={id}
              attachment={attachment}
              upload={null}
              tile
            />
          ))}
        </div>
      ) : (
        items.map((message) => (
          <SharedRow
            key={message.id}
            message={message}
            conversation={conversation}
          />
        ))
      )}
      {error ? (
        <p className="panel-hint centered" role="alert">
          {error}{' '}
          <button type="button" className="link" onClick={loadMore}>
            {t('Повторить')}
          </button>
        </p>
      ) : loading ? (
        <p className="panel-hint centered">{t('Загружаем…')}</p>
      ) : hasMore ? (
        <button type="button" className="text-button" onClick={loadMore}>
          {t('Показать ещё')}
        </button>
      ) : (
        items.length === 0 && <p className="panel-hint centered">{empty}</p>
      )}
    </div>
  );
}
