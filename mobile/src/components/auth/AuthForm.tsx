import type { PendingRegistration } from '@chat/shared';
import { useState } from 'react';
import { useAction } from '@/hooks/use-action';
import { signIn, signUp } from '@/services/auth-service';
import { loadServerUrl, normalizeServerUrl } from '@/services/server-url';
import { setSession } from '@/stores/session-store';
import { useT } from '@/stores/settings-store';
import { Button } from '../ui/Button';
import { ErrorText } from '../ui/ErrorText';
import { TextField } from '../ui/TextField';
import { AuthLayout } from './AuthLayout';
import { CodeForm } from './CodeForm';
import { PasswordField } from './PasswordField';

const EMPTY = { displayName: '', email: '', username: '', password: '' };

export function AuthForm() {
  const t = useT();
  const [isNew, setIsNew] = useState(false);
  // Живёт и на шаге с кодом: вернулись назад, а анкета заполнена
  const [form, setForm] = useState(EMPTY);
  const [server, setServer] = useState(loadServerUrl);
  const [pending, setPending] = useState<PendingRegistration | null>(null);
  const { busy, error, run } = useAction();

  const serverUrl = normalizeServerUrl(server);
  const field = (name: keyof typeof EMPTY) => ({
    value: form[name],
    onChangeText: (value: string) => setForm({ ...form, [name]: value }),
  });
  const ready =
    Boolean(server.trim() && form.username.trim() && form.password) &&
    (!isNew || Boolean(form.displayName.trim() && form.email.trim()));

  const submit = () => {
    if (!ready || busy) return;
    const { password } = form;
    const username = form.username.trim();
    void run(async () => {
      if (!isNew) {
        setSession(await signIn(serverUrl, { username, password }));
        return;
      }
      setPending(
        await signUp(serverUrl, {
          username,
          password,
          displayName: form.displayName.trim(),
          email: form.email.trim(),
        }),
      );
    });
  };

  if (pending) {
    return (
      <CodeForm
        serverUrl={serverUrl}
        registration={pending}
        onBack={() => setPending(null)}
      />
    );
  }

  return (
    <AuthLayout
      icon="logo"
      title={isNew ? t('Регистрация') : t('Вход в чат')}
      lead={
        isNew
          ? t('Придумайте логин, по нему вас смогут найти другие')
          : t('Введите логин и пароль, чтобы продолжить общение')
      }
    >
      {isNew && (
        <>
          <TextField
            label={t('Имя')}
            autoComplete="name"
            maxLength={48}
            {...field('displayName')}
          />
          <TextField
            label={t('Email')}
            hint={t('Пришлём на него код')}
            keyboardType="email-address"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={254}
            {...field('email')}
          />
        </>
      )}
      <TextField
        label={t('Логин')}
        hint={
          isNew ? t('Латинские буквы, цифры и _, от 3 символов') : undefined
        }
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect={false}
        {...field('username')}
      />
      <PasswordField isNew={isNew} onSubmit={submit} {...field('password')} />
      <TextField
        label={t('Адрес сервера')}
        value={server}
        onChangeText={setServer}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <ErrorText error={error} />
      <Button
        kind="primary"
        disabled={busy || !ready}
        title={
          busy ? t('Подождите…') : isNew ? t('Создать аккаунт') : t('Войти')
        }
        onPress={submit}
      />
      <Button
        title={isNew ? t('У меня уже есть аккаунт') : t('Создать аккаунт')}
        style={{ marginTop: 8 }}
        onPress={() => setIsNew(!isNew)}
      />
    </AuthLayout>
  );
}
