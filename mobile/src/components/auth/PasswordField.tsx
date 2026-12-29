import { useState } from 'react';
import { useT } from '@/stores/settings-store';
import { IconButton } from '../ui/IconButton';
import { TextField } from '../ui/TextField';

interface Props {
  isNew: boolean;
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
}

export function PasswordField({ isNew, value, onChangeText, onSubmit }: Props) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      label={t('Пароль')}
      hint={isNew ? t('Не короче 8 символов') : undefined}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      returnKeyType="go"
      onSubmitEditing={onSubmit}
      action={
        <IconButton
          icon={visible ? 'eyeCrossed' : 'eye'}
          label={t('Показать пароль')}
          onPress={() => setVisible(!visible)}
        />
      }
    />
  );
}
