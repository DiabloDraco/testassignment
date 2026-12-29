import { useState } from 'react';
import {
  type LayoutRectangle,
  Modal,
  Platform,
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
  const [chosen, setChosen] = useState<MenuItem | null>(null);
  const choose = (item: MenuItem) => {
    // iPhone не покажет новое окно, пока закрывается это: ждём onDismiss
    if (Platform.OS === 'ios') return setChosen((current) => current ?? item);
    onClose();
    item.onSelect();
  };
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
      visible={!chosen}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onDismiss={() => {
        if (!chosen) return;
        onClose();
        chosen.onSelect();
      }}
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
        {items.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="menuitem"
            android_ripple={{ color: colors.line }}
            style={styles.item}
            onPress={() => choose(item)}
          >
            <Icon
              name={item.icon}
              size={22}
              color={item.danger ? colors.danger : colors.hint}
            />
            <Label
              weight="500"
              color={item.danger ? colors.danger : colors.text}
            >
              {item.label}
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
