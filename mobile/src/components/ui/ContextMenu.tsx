import { useState } from 'react';
import {
  type LayoutRectangle,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/stores/settings-store';
import { createStyles, useColors } from '@/theme/use-theme';
import { Icon, type IconName } from './icons';
import { Label } from './Label';

export interface MenuItem {
  label: string;
  icon: IconName;
  danger?: boolean;
  onSelect: () => void;
}

interface Props {
  /** Точка нажатия в координатах экрана */
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}

const MARGIN = 8;

/** Меню у пальца. Закрывается кнопкой «назад» и нажатием мимо. */
export function ContextMenu({ x, y, items, onClose }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useStyles();
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Пока размер неизвестен, меню невидимо: иначе оно мелькнуло бы не на месте
  const [size, setSize] = useState<LayoutRectangle | null>(null);
  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(value, max));

  const position = size && {
    left: clamp(x, MARGIN, screen.width - size.width - MARGIN),
    top: clamp(
      y,
      insets.top + MARGIN,
      screen.height - insets.bottom - size.height - MARGIN,
    ),
  };

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Закрыть')}
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
      <View
        accessibilityRole="menu"
        onLayout={(event) => setSize(event.nativeEvent.layout)}
        style={[styles.menu, position ?? styles.hidden]}
      >
        {items.map(({ label, icon, danger, onSelect }) => (
          <Pressable
            key={label}
            accessibilityRole="menuitem"
            android_ripple={{ color: colors.line }}
            style={styles.item}
            onPress={() => {
              onClose();
              onSelect();
            }}
          >
            <Icon
              name={icon}
              size={22}
              color={danger ? colors.danger : colors.hint}
            />
            <Label weight="500" color={danger ? colors.danger : colors.text}>
              {label}
            </Label>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const useStyles = createStyles((colors) => ({
  menu: {
    position: 'absolute',
    minWidth: 210,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.paper,
    boxShadow: '0 4px 24px #10232f4d',
  },
  hidden: { opacity: 0 },
  item: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
  },
}));
