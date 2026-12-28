import { useState } from 'react';
import { useT } from '../../stores/settings-store';
import { EyeIcon } from '../ui/icons';
import { TextField } from '../ui/TextField';

export function PasswordField({ isNew }: { isNew: boolean }) {
  const t = useT();
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      label={t('Пароль')}
      hint={isNew ? t('Не короче 8 символов') : undefined}
      name="password"
      type={visible ? 'text' : 'password'}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      autoCapitalize="none"
      spellCheck={false}
      required
      action={
        <button
          type="button"
          className="field-action"
          aria-label={t('Показать пароль')}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <EyeIcon crossed={visible} />
        </button>
      }
    />
  );
}
