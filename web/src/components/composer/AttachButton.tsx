import { type FocusEvent, useRef, useState } from 'react';
import { MEDIA_ACCEPT } from '../../services/attachment-drafts';
import { useT } from '../../stores/settings-store';
import { CameraIcon, ClipIcon, FileIcon } from '../ui/icons';

interface Props {
  onFiles: (files: File[], asFiles: boolean) => void;
}

/** Скрепка с выбором: показать как фото и видео или отправить файлом. */
export function AttachButton({ onFiles }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const asFiles = useRef(false);

  const pick = (files: boolean) => {
    asFiles.current = files;
    input.current!.accept = files ? '' : MEDIA_ACCEPT;
    input.current!.click();
    setOpen(false);
  };

  return (
    <div
      className="attach"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        setOpen(false);
      }}
      onBlur={(event: FocusEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="icon-button"
        aria-label={t('Прикрепить')}
        title={t('Прикрепить')}
        aria-expanded={open}
        // Safari не даёт фокус кнопке по нажатию, а меню закрывается по его уходу
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(!open);
        }}
      >
        <ClipIcon />
      </button>
      {open && (
        <div
          className="attach-menu"
          // Нажатие внутри меню не должно уводить фокус и закрывать его раньше
          onMouseDown={(event) => event.preventDefault()}
        >
          <button type="button" onClick={() => pick(false)}>
            <CameraIcon />
            {t('Фото или видео')}
          </button>
          <button type="button" onClick={() => pick(true)}>
            <FileIcon />
            {t('Файл')}
          </button>
        </div>
      )}
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Иначе тот же файл нельзя выбрать второй раз подряд
          event.target.value = '';
          if (files.length) onFiles(files, asFiles.current);
        }}
      />
    </div>
  );
}
