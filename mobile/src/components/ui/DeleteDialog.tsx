import { canDeleteForAll, type Conversation, type Message } from '@chat/shared';
import { useState } from 'react';
import { useAction } from '@/hooks/use-action';
import { useChat } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { ErrorText } from './ErrorText';
import { Label } from './Label';
import { Option } from './Option';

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

  const submit = async () => {
    // В «Избранном» других участников нет
    if (await run(() => onDelete(saved || forEveryone))) onClose();
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button title={t('Отмена')} onPress={onClose} />
          <Button
            title={saved || forEveryone ? t('Удалить') : t('Удалить у себя')}
            danger
            disabled={busy}
            onPress={() => void submit()}
          />
        </>
      }
    >
      {text && <Label>{text}</Label>}
      {canAsk && (
        <Option
          kind="checkbox"
          checked={forEveryone}
          label={
            group
              ? t('Удалить у всех')
              : t('Удалить также у собеседника ({name})', {
                  name: peer.displayName,
                })
          }
          onPress={() => setForEveryone(!forEveryone)}
        />
      )}
      <ErrorText error={error} />
    </Dialog>
  );
}
