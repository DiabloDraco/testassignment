import { useRef, useState } from 'react';
import { View, type ViewInstance } from 'react-native';
import { useT } from '@/stores/settings-store';
import { menuPoint, type Point } from '@/utils/menu-point';
import { ContextMenu } from '../ui/ContextMenu';
import { IconButton } from '../ui/IconButton';

interface Props {
  onMedia: () => void;
  onFiles: () => void;
}

/** Скрепка с выбором: показать как фото и видео или отправить файлом. */
export function AttachButton({ onMedia, onFiles }: Props) {
  const t = useT();
  const [menu, setMenu] = useState<Point | null>(null);
  const button = useRef<ViewInstance>(null);
  return (
    <>
      <View ref={button}>
        <IconButton
          icon="clip"
          label={t('Прикрепить')}
          style={{ height: 54 }}
          onPress={async (event) =>
            setMenu(await menuPoint(event, button.current))
          }
        />
      </View>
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
