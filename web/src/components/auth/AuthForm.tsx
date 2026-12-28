import type { PendingRegistration, Registration } from '@chat/shared';
import { type FormEvent, useState } from 'react';
import { signIn, signUp } from '../../services/auth-service';
import { setSession } from '../../stores/session-store';
import { useT } from '../../stores/settings-store';
import { LogoIcon } from '../ui/icons';
import { TextField } from '../ui/TextField';
import { CodeForm } from './CodeForm';
import { PasswordField } from './PasswordField';

export function AuthForm() {
  const t = useT();
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingRegistration | null>(null);
  // Вернулись от кода назад: анкету не нужно заполнять заново
  const [draft, setDraft] = useState<Registration | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '');
    const credentials = {
      username: field('username'),
      password: field('password'),
    };

    setBusy(true);
    setError(null);
    try {
      if (isNew) {
        const registration = {
          ...credentials,
          displayName: field('displayName'),
          email: field('email'),
        };
        setPending(await signUp(registration));
        setDraft(registration);
        setBusy(false);
      } else {
        setSession(await signIn(credentials));
      }
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  };

  if (pending) {
    return <CodeForm registration={pending} onBack={() => setPending(null)} />;
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="auth-logo">
        <LogoIcon />
      </div>
      <h1>{isNew ? t('Регистрация') : t('Вход в чат')}</h1>
      <p className="auth-lead">
        {isNew
          ? t('Придумайте логин, по нему вас смогут найти другие')
          : t('Введите логин и пароль, чтобы продолжить общение')}
      </p>
      {isNew && (
        <TextField
          label={t('Имя')}
          name="displayName"
          autoComplete="name"
          maxLength={48}
          defaultValue={draft?.displayName}
          required
        />
      )}
      {isNew && (
        <TextField
          label={t('Email')}
          hint={t('Пришлём на него код')}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={draft?.email}
          required
        />
      )}
      <TextField
        label={t('Логин')}
        hint={
          isNew ? t('Латинские буквы, цифры и _, от 3 символов') : undefined
        }
        name="username"
        defaultValue={draft?.username}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
      />
      <PasswordField isNew={isNew} />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? t('Подождите…') : isNew ? t('Создать аккаунт') : t('Войти')}
      </button>
      <button
        type="button"
        className="auth-switch"
        onClick={() => {
          setIsNew(!isNew);
          setError(null);
        }}
      >
        {isNew ? t('У меня уже есть аккаунт') : t('Создать аккаунт')}
      </button>
    </form>
  );
}
