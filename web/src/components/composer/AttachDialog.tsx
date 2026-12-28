import { formatSize } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import type { PreparedFiles } from '../../services/attachment-drafts';
import { useT } from '../../stores/settings-store';
import { FileIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';

interface Props {
  prepared: PreparedFiles;
  onSend: (caption: string) => void;
  onCancel: () => void;
}

/** Последний взгляд на файлы перед отправкой и подпись к ним. */
export function AttachDialog({ prepared, onSend, onCancel }: Props) {
  const t = useT();
  const { drafts, error } = prepared;
  const [caption, setCaption] = useState('');

  return (
    <Modal
      className="attach-dialog"
      label={t('Отправка файлов')}
      onClose={onCancel}
    >
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          onSend(caption);
        }}
      >
        <h2>
          {drafts.length > 1
            ? t('Файлы: {count}', { count: drafts.length })
            : t('Отправить')}
        </h2>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <ul className={drafts.length > 1 ? 'previews many' : 'previews'}>
          {drafts.map(({ info, file, previewUrl }) => (
            <li key={previewUrl}>
              {info.kind === 'image' && (
                <img src={previewUrl} alt={info.name} />
              )}
              {info.kind === 'video' && (
                <video src={`${previewUrl}#t=0.001`} muted playsInline />
              )}
              {info.kind === 'file' && (
                <div className="file">
                  <span className="round">
                    <FileIcon />
                  </span>
                  <span className="file-name">{info.name}</span>
                  <small>{formatSize(file.size)}</small>
                </div>
              )}
            </li>
          ))}
        </ul>
        {drafts.length > 0 && (
          <input
            className="caption"
            placeholder={t('Подпись')}
            aria-label={t('Подпись')}
            maxLength={4000}
            autoFocus
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
          />
        )}
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onCancel}>
            {t('Отмена')}
          </button>
          {drafts.length > 0 && (
            <button className="primary">{t('Отправить')}</button>
          )}
        </div>
      </form>
    </Modal>
  );
}
