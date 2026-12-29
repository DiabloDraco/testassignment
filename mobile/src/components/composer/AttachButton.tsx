import { useState } from 'react';
import { useT } from '@/stores/settings-store';
import { ContextMenu } from '../ui/ContextMenu';
import { IconButton } from '../ui/IconButton';

interface Props {
  onMedia: () => void;
  onFiles: () => void;
}

/** Скрепка с выбором: показать как фото и видео или отправить файлом. */
export function AttachButton({ onMedia, onFiles }: Props) {
  const t = useT();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  return (
    <>
      <IconButton
        icon="clip"
        label={t('Прикрепить')}
        style={{ height: 54 }}
        onPress={({ nativeEvent: { pageX, pageY } }) =>
          setMenu({ x: pageX, y: pageY })
        }
      />
      {menu && (
        <ContextMenu
          {...menu}
          items={[
            { label: t('Фото или видео'), icon: 'camera', onSelect: onMedia },
            { label: t('Файл'), icon: 'file', onSelect: onFiles },
          ]}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
