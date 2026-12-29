import { canDeleteForAll, type Conversation, type Message } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { Modal } from './Modal';

interface Props {
  title: string;
  /** Чем это кончится. Для «Избранного» есть своё пояснение */
  note?: string;
  conversation: Conversation;
  /** Нет сообщения: удаляем весь диалог */
  message?: Message;
  onDelete: (forEveryone: boolean) => Promise<void>;
  onClose: () => void;
}

/** Подтверждение: удалить только у себя или ещё и у собеседника. */
export function DeleteDialog({
  title,
  note,
  conversation,
  message,
  onDelete,
  onClose,
}: Props) {
  const t = useT();
  const { me } = useChat();
  const { saved, peer, group } = conversation;
  const canAsk =
    !saved && (!message || canDeleteForAll(conversation, message, me.id));
  const [forEveryone, setForEveryone] = useState(false);
  const { busy, error, run } = useAction();
  const text = note ?? (saved ? t('Вернуть его будет нельзя.') : null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // В «Избранном» других участников нет
    if (await run(() => onDelete(saved || forEveryone))) onClose();
  };

  return (
    <Modal className="confirm" label={title} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {canAsk && (
          <label className="confirm-check">
            <input
              type="checkbox"
              checked={forEveryone}
              onChange={(event) => setForEveryone(event.target.checked)}
            />
            <span>
              {group
                ? t('Удалить у всех')
                : t('Удалить также у собеседника ({name})', {
                    name: peer.displayName,
                  })}
            </span>
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onClose}>
            {t('Отмена')}
          </button>
          <button className="text-button danger" disabled={busy}>
            {saved || forEveryone ? t('Удалить') : t('Удалить у себя')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
