import { formatDuration, type PendingRegistration } from '@chat/shared';
import { useEffect, useState } from 'react';
import { useAction } from '@/hooks/use-action';
import { useBackPress } from '@/hooks/use-back-press';
import { confirmSignUp, resendCode } from '@/services/auth-service';
import { setSession } from '@/stores/session-store';
import { useT } from '@/stores/settings-store';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { TextField } from '../ui/TextField';
import { AuthLayout } from './AuthLayout';

const CODE_LENGTH = 6;

interface Props {
  serverUrl: string;
  registration: PendingRegistration;
  onBack: () => void;
}

/** Второй шаг регистрации: код из письма. */
export function CodeForm({ serverUrl, registration, onBack }: Props) {
  const t = useT();
  const { id, email, mailed, retryAfter } = registration;
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(retryAfter);
  const { busy, error, run } = useAction();
  useBackPress(true, onBack);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const confirm = async (value: string) => {
    const done = await run(async () =>
      setSession(await confirmSignUp(serverUrl, id, value)),
    );
    if (!done) setCode('');
  };

  const change = (value: string) => {
    // Поле не выключаем: вместе с ним закрылась бы клавиатура
    if (busy) return;
    const next = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(next);
    // Последняя цифра: нажимать кнопку уже незачем
    if (next.length === CODE_LENGTH && next !== code) void confirm(next);
  };

  return (
    <AuthLayout
      icon="mail"
      title={t('Проверьте почту')}
      lead={
        mailed
          ? t('Мы отправили код на {email}', { email })
          : t('Почта на сервере не настроена. Код напечатан в его журнале')
      }
    >
      <TextField
        label={t('Код из письма')}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        autoFocus
        value={code}
        onChangeText={change}
        style={{ fontSize: 22, letterSpacing: 6 }}
      />
      <ErrorText error={error} />
      <Button
        kind="primary"
        disabled={busy || code.length !== CODE_LENGTH}
        title={busy ? t('Подождите…') : t('Подтвердить')}
        onPress={() => void confirm(code)}
      />
      <Button
        style={{ marginTop: 8 }}
        disabled={busy || wait > 0}
        title={
          wait > 0
            ? t('Отправить ещё раз через {time}', {
                time: formatDuration(wait),
              })
            : t('Отправить код ещё раз')
        }
        onPress={() =>
          void run(async () =>
            setWait((await resendCode(serverUrl, id)).retryAfter),
          )
        }
      />
      <Button title={t('Изменить данные')} onPress={onBack} />
    </AuthLayout>
  );
}
