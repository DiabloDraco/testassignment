import type { AttachmentDraft, Phrase } from '@chat/shared';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  TextInput,
  type TextInputInstance,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDraft } from '@/hooks/use-draft';
import { useHoldToRecord } from '@/hooks/use-hold-to-record';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useRecorder } from '@/hooks/use-recorder';
import { CIRCLE_MAX_SECONDS } from '@/services/circle-recorder';
import type { RecordKind } from '@/services/recorder';
import { changeSettings, useSettings, useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { Pill } from '../thread/Pill';
import { Icon } from '../ui/icons';
import { FONT, MAX_FONT_SCALE } from '../ui/Label';
import { AttachButton } from './AttachButton';
import { CirclePreview } from './CirclePreview';
import { RecordButton } from './RecordButton';
import { RecordingStatus } from './RecordingStatus';

const MENU_CLOSE_MS = 350;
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
  onMedia: () => void;
  onFiles: () => void;
  onTyping: () => void;
}

export function Composer({
  draftKey,
  reply,
  replyId,
  onSend,
  onRecorded,
  onMedia,
  onFiles,
  onTyping,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  const { recordKind } = useSettings();
  const [text, setText] = useDraft(draftKey);
  const [hint, setHint] = useState<{ text: Phrase } | null>(null);
  const recorder = useRecorder(onRecorded, () =>
    setHint({ text: HOLD_HINT[recordKind] }),
  );
  const flipButton = useRef<ViewInstance>(null);
  const hold = useHoldToRecord({
    recorder,
    flipButton,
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
  const field = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  // Выбрали «Ответить»: можно сразу писать
  useEffect(() => {
    if (!replyId) return;
    // Пока закрывается окно меню, клавиатура не откроется
    const timer = setTimeout(() => field.current?.focus(), MENU_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [replyId]);

  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  const { seconds, cameraOpen, cameraReady, error } = recorder;
  const recording = seconds !== null;
  const typed = text.trim() !== '';
  const message = error ?? (hint && t(hint.text));

  return (
    <>
      {cameraOpen && (
        <CirclePreview
          seconds={seconds ?? 0}
          facing={recorder.facing}
          onReady={cameraReady}
          flipButton={flipButton}
          onFlip={recorder.flip}
        />
      )}
      <View
        style={[
          styles.composer,
          { paddingBottom: keyboard ? 8 : insets.bottom + 8 },
        ]}
      >
        {message && (
          <View
            style={[styles.message, { marginBottom: insets.bottom }]}
            pointerEvents="none"
            accessibilityLiveRegion="polite"
          >
            <Pill>{message}</Pill>
          </View>
        )}
        <View style={styles.box}>
          {recording ? (
            <RecordingStatus
              seconds={seconds}
              full={cameraOpen && seconds >= CIRCLE_MAX_SECONDS}
              locked={hold.locked}
              onCancel={recorder.cancel}
            />
          ) : (
            <>
              {reply}
              <View style={styles.line}>
                <TextInput
                  ref={field}
                  multiline
                  maxLength={4000}
                  value={text}
                  placeholder={t('Сообщение')}
                  placeholderTextColor={colors.hint}
                  accessibilityLabel={t('Сообщение')}
                  cursorColor={colors.accent}
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  onChangeText={(next) => {
                    setText(next);
                    if (next.trim()) onTyping();
                  }}
                  style={styles.input}
                />
                <AttachButton onMedia={onMedia} onFiles={onFiles} />
              </View>
            </>
          )}
        </View>
        {hold.locked && (
          <SendButton
            label={t('Отправить запись')}
            onPress={() => void recorder.finish()}
          />
        )}
        {!recording && typed && (
          <SendButton label={t('Отправить')} onPress={send} />
        )}
        {/* Одна и та же кнопка до и во время записи: её держит палец */}
        {!hold.locked && !typed && (
          <RecordButton
            key="record"
            kind={recordKind}
            active={recording || recorder.preparing}
            handlers={hold.handlers}
          />
        )}
      </View>
    </>
  );
}

interface SendProps {
  label: string;
  onPress: () => void;
}

function SendButton({ label, onPress }: SendProps) {
  const styles = useStyles();
  return (
    // Фон у обёртки: на Android волна без границ стирает фон самой кнопки
    <View style={styles.send}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        android_ripple={{ color: '#ffffff33' }}
        onPress={onPress}
        style={styles.sendTap}
      >
        <Icon name="send" size={26} color="#ffffff" strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  composer: {
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  message: { position: 'absolute', right: 8, bottom: '100%', left: 8 },
  box: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: colors.paper,
    boxShadow: '0 1px 2px #10232f26',
  },
  line: { flexDirection: 'row', alignItems: 'flex-end', paddingRight: 4 },
  input: {
    flex: 1,
    minHeight: 54,
    maxHeight: 160,
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 16,
    paddingBottom: 16,
    fontFamily: FONT,
    fontSize: 16,
    color: colors.text,
  },
  send: {
    width: 54,
    height: 54,
    overflow: 'hidden',
    borderRadius: 27,
    backgroundColor: colors.blue,
  },
  sendTap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
}));
