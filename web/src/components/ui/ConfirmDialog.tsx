import type { FormEvent } from 'react';
import { useAction } from '../../hooks/use-action';
import { useT } from '../../stores/settings-store';
import { Modal } from './Modal';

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

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(onConfirm)) onClose();
  };

  return (
    <Modal className="confirm" label={title} onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <h2>{title}</h2>
        <p>{text}</p>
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
            {action}
          </button>
        </div>
      </form>
    </Modal>
  );
}
