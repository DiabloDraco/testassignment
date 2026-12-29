import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStyles, useColors } from '@/theme/use-theme';
import { Label } from '../ui/Label';
import { ScreenHeader } from '../ui/ScreenHeader';

/** Экран настроек: шапка и прокрутка под ней. */
export function Panel({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  /** Не прокручивается: кнопка под длинным списком */
  footer?: ReactNode;
}) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <ScreenHeader title={title} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: footer ? 0 : insets.bottom + 24,
        }}
      >
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/** Раздел экрана. inset отодвигает содержимое от краёв. */
export function Group({
  title,
  inset,
  children,
}: {
  title?: string;
  inset?: boolean;
  children: ReactNode;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.group}>
      {title && (
        <Label
          size={14}
          weight="600"
          color={colors.accent}
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </Label>
      )}
      <View style={inset && styles.inset}>{children}</View>
    </View>
  );
}

export function Hint({
  children,
  center,
}: {
  children: string;
  center?: boolean;
}) {
  const colors = useColors();
  return (
    <Label
      size={14}
      center={center}
      color={colors.hint}
      style={{ paddingHorizontal: 20, paddingVertical: 8, lineHeight: 20 }}
    >
      {children}
    </Label>
  );
}

const useStyles = createStyles((colors) => ({
  group: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  title: { paddingHorizontal: 20, paddingVertical: 8 },
  inset: { paddingHorizontal: 20 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
}));
