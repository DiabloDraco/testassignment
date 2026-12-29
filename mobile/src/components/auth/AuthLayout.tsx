import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '@/theme/use-theme';
import { Icon, type IconName } from '../ui/icons';
import { Label } from '../ui/Label';

interface Props {
  icon: IconName;
  title: string;
  lead: string;
  children: ReactNode;
}

/** Общий вид шагов входа: круг с иконкой, заголовок и пояснение. */
export function AuthLayout({ icon, title, lead, children }: Props) {
  const colors = useColors();
  return (
    <View style={styles.form}>
      <View style={[styles.logo, { backgroundColor: colors.blue }]}>
        <Icon name={icon} size={64} color="#ffffff" filled />
      </View>
      <Label size={28} weight="600" center accessibilityRole="header">
        {title}
      </Label>
      <Label center color={colors.hint} style={styles.lead}>
        {lead}
      </Label>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  logo: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
    borderRadius: 56,
  },
  lead: {
    maxWidth: 300,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 32,
    lineHeight: 22,
  },
});
