import { useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

/** Правая часть, пока диалог не выбран. */
export function EmptyThread() {
  const t = useT();
  const noDialogs = useChatState((state) =>
    state.conversations?.every(({ saved }) => saved),
  );

  return (
    <main className="placeholder">
      <p>
        {noDialogs
          ? t('Найдите человека слева и напишите первым')
          : t('Выберите диалог слева')}
      </p>
    </main>
  );
}
