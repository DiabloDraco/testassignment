import type { User } from '@chat/shared';
import { useT } from '../../stores/settings-store';
import { Avatar } from './Avatar';
import { CameraIcon } from './icons';

interface Props {
  user: User;
  disabled: boolean;
  onPick: (file: File) => void;
}

/** Круг с фото: нажатие открывает выбор файла. */
export function AvatarUpload({ user, disabled, onPick }: Props) {
  const t = useT();
  return (
    <label className="avatar-upload">
      <Avatar user={{ ...user, online: false }} />
      <span className="avatar-upload-icon">
        <CameraIcon />
      </span>
      <input
        type="file"
        accept="image/*"
        aria-label={t('Загрузить фото')}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onPick(file);
          // Иначе тот же файл нельзя выбрать второй раз подряд
          event.target.value = '';
        }}
      />
    </label>
  );
}
