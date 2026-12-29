import type { FormEvent, ReactNode } from 'react';
import { useAction } from '../../hooks/use-action';
import { useT } from '../../stores/settings-store';
import { CloseIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';

interface Props {
  title: string;
  /** Надпись на кнопке внизу */
  action: string;
  ready: boolean;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}

/** Окно со списком людей и кнопкой под ним. */
export function GroupDialog({
  title,
  action,
  ready,
  onSubmit,
  onClose,
  children,
}: Props) {
  const t = useT();
  const { busy, error, run } = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(onSubmit)) onClose();
  };

  return (
    <Modal className="chooser" label={title} onClose={onClose}>
      <header className="chooser-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('Закрыть')}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </header>
      <form className="group-form" onSubmit={(event) => void submit(event)}>
        {children}
        <footer>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy || !ready}>
            {busy ? t('Подождите…') : action}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
