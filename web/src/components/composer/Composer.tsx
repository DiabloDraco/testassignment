import type { AttachmentDraft, Phrase } from '@chat/shared';
import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useDraft } from '../../hooks/use-draft';
import { useHoldToRecord } from '../../hooks/use-hold-to-record';
import { useRecorder } from '../../hooks/use-recorder';
import { CIRCLE_MAX_SECONDS } from '../../services/circle-recorder';
import type { RecordKind } from '../../services/recorder';
import { changeSettings, useSettings, useT } from '../../stores/settings-store';
import { SendIcon } from '../ui/icons';
import { AttachButton } from './AttachButton';
import { CirclePreview } from './CirclePreview';
import { RecordButton } from './RecordButton';
import { RecordingStatus } from './RecordingStatus';

const HINT_MS = 2_500;

const HOLD_HINT: Record<RecordKind, Phrase> = {
  voice: 'Удерживайте кнопку, чтобы записать голосовое',
  circle: 'Удерживайте кнопку, чтобы записать кружок',
};

interface Props {
  /** Под этим именем хранится недописанный текст */
  draftKey: string;
  /** Цитата над полем, если это ответ */
  reply?: ReactNode;
  replyId?: number;
  onSend: (text: string) => void;
  /** Записали голосовое или кружок */
  onRecorded: (draft: AttachmentDraft) => void;
  onFiles: (files: File[], asFiles: boolean) => void;
  onTyping: () => void;
}

export function Composer({
  draftKey,
  reply,
  replyId,
  onSend,
  onRecorded,
  onFiles,
  onTyping,
}: Props) {
  const t = useT();
  const { sendByEnter, recordKind } = useSettings();
  const [text, setText] = useDraft(draftKey);
  const [hint, setHint] = useState<{ text: Phrase } | null>(null);
  const recorder = useRecorder(onRecorded);
  const hold = useHoldToRecord({
    recorder,
    onStart: () => {
      setHint(null);
      void recorder.start(recordKind);
    },
    onTap: () => {
      const next = recordKind === 'voice' ? 'circle' : 'voice';
      changeSettings({ recordKind: next });
      setHint({ text: HOLD_HINT[next] });
    },
    onEarly: () => setHint({ text: HOLD_HINT[recordKind] }),
  });
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  // Выбрали «Ответить»: можно сразу писать
  useEffect(() => {
    if (replyId) field.current?.focus();
  }, [replyId]);

  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // isComposing: Enter подтверждает ввод иероглифов, а не отправку
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    const wantsSend = sendByEnter
      ? !event.shiftKey
      : event.ctrlKey || event.metaKey;
    if (!wantsSend) return;
    event.preventDefault();
    send();
  };

  // Скриншот из буфера. Если рядом есть текст, человек вставляет именно его
  const onPaste = (event: ClipboardEvent) => {
    const files = [...event.clipboardData.files];
    if (!files.length || event.clipboardData.types.includes('text/plain'))
      return;
    event.preventDefault();
    onFiles(files, false);
  };

  const { seconds, stream } = recorder;
  const recording = seconds !== null;

  return (
    <>
      {stream && <CirclePreview stream={stream} seconds={seconds ?? 0} />}
      <form
        className={recording ? 'composer above-overlay' : 'composer'}
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          send();
        }}
      >
        {recorder.error && (
          <p className="composer-error" role="alert">
            {recorder.error}
          </p>
        )}
        {hint && !recorder.error && (
          <p className="composer-error hint-only" role="status">
            {t(hint.text)}
          </p>
        )}
        {recording ? (
          <RecordingStatus
            seconds={seconds}
            full={stream !== null && seconds >= CIRCLE_MAX_SECONDS}
            locked={hold.locked}
            onCancel={recorder.cancel}
          />
        ) : (
          <div className="composer-box">
            {reply}
            <AttachButton onFiles={onFiles} />
            <textarea
              ref={field}
              rows={1}
              maxLength={4000}
              placeholder={t('Сообщение')}
              aria-label={t('Сообщение')}
              autoFocus
              value={text}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onChange={(event) => {
                setText(event.target.value);
                if (event.target.value.trim()) onTyping();
              }}
            />
          </div>
        )}
        {hold.locked && (
          <button
            key="finish"
            type="button"
            className="send"
            aria-label={t('Отправить запись')}
            autoFocus
            onClick={() => void recorder.finish()}
          >
            <SendIcon />
          </button>
        )}
        {!recording && text.trim() && (
          <button key="send" className="send" aria-label={t('Отправить')}>
            <SendIcon />
          </button>
        )}
        {/* Одна и та же кнопка до и во время записи: её держит палец */}
        {!hold.locked && !text.trim() && (
          <RecordButton
            key="record"
            kind={recordKind}
            recording={recording}
            onPress={hold.press}
          />
        )}
      </form>
    </>
  );
}
