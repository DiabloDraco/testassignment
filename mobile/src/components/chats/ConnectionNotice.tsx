import { useChatState } from '@/stores/chat-store';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { Label } from '../ui/Label';

export function ConnectionNotice() {
  const t = useT();
  const colors = useColors();
  // До первой загрузки списка о связи не сообщаем
  const offline = useChatState(
    (state) => !state.connected && state.conversations !== null,
  );
  if (!offline) return null;
  return (
    <Label
      size={14}
      center
      accessibilityLiveRegion="polite"
      style={{ padding: 8, backgroundColor: colors.notice }}
    >
      {t('Нет связи, переподключаемся…')}
    </Label>
  );
}
