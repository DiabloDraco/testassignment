import { useAction } from '@/hooks/use-action';
import { useT } from '@/stores/settings-store';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { ErrorText } from './ErrorText';
import { Label } from './Label';

interface Props {
  title: string;
  /** Чем это кончится */
  text: string;
  /** Надпись на кнопке */
  action: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Переспрашивает перед тем, что нельзя вернуть. */
export function ConfirmDialog({
  title,
  text,
  action,
  onConfirm,
  onClose,
}: Props) {
  const t = useT();
  const { busy, error, run } = useAction();

  const submit = async () => {
    if (await run(onConfirm)) onClose();
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button title={t('Отмена')} onPress={onClose} />
          <Button
            title={action}
            danger
            disabled={busy}
            onPress={() => void submit()}
          />
        </>
      }
    >
      <Label style={{ lineHeight: 22 }}>{text}</Label>
      <ErrorText error={error} />
    </Dialog>
  );
}
