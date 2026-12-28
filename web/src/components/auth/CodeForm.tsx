import { formatDuration, type PendingRegistration } from '@chat/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useAction } from '../../hooks/use-action';
import { confirmSignUp, resendCode } from '../../services/auth-service';
import { setSession } from '../../stores/session-store';
import { useT } from '../../stores/settings-store';
import { MailIcon } from '../ui/icons';
import { TextField } from '../ui/TextField';

const CODE_LENGTH = 6;

interface Props {
  registration: PendingRegistration;
  onBack: () => void;
}

/** Второй шаг регистрации: код из письма. */
export function CodeForm({ registration, onBack }: Props) {
  const t = useT();
  const { id, email, mailed, retryAfter } = registration;
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(retryAfter);
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const confirm = async (value: string) => {
    const done = await run(async () =>
      setSession(await confirmSignUp(id, value)),
    );
    if (!done) setCode('');
  };

  const resend = async () => {
    await run(async () => {
      const next = await resendCode(id);
      setWait(next.retryAfter);
    });
  };

  return (
    <form
      className="auth-form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void confirm(code);
      }}
    >
      <div className="auth-logo">
        <MailIcon />
      </div>
      <h1>{t('Проверьте почту')}</h1>
      <p className="auth-lead">
        {mailed
          ? t('Мы отправили код на {email}', { email })
          : t('Почта на сервере не настроена. Код напечатан в его журнале')}
      </p>
      <TextField
        label={t('Код из письма')}
        className="code-input"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        required
        readOnly={busy}
        value={code}
        onChange={(event) => {
          const next = event.target.value
            .replace(/\D/g, '')
            .slice(0, CODE_LENGTH);
          setCode(next);
          // Последняя цифра: нажимать кнопку уже незачем
          if (next.length === CODE_LENGTH && next !== code) void confirm(next);
        }}
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="primary"
        disabled={busy || code.length !== CODE_LENGTH}
      >
        {t(busy ? 'Подождите…' : 'Подтвердить')}
      </button>
      <button
        type="button"
        className="auth-switch"
        disabled={busy || wait > 0}
        onClick={() => void resend()}
      >
        {wait > 0
          ? t('Отправить ещё раз через {time}', {
              time: formatDuration(wait),
            })
          : t('Отправить код ещё раз')}
      </button>
      <button type="button" className="auth-switch" onClick={onBack}>
        {t('Изменить данные')}
      </button>
    </form>
  );
}
