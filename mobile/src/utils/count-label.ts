import { getLanguage } from '@chat/shared';

/** 1 диалог, 2 диалога, 5 диалогов. В Hermes нет Intl.PluralRules. */
export function countLabel(count: number): string {
  switch (getLanguage()) {
    case 'uz':
      return `${count} ta suhbat`;
    case 'en':
      return `${count} ${count === 1 ? 'chat' : 'chats'}`;
    case 'ru':
      return `${count} ${russianForm(count)}`;
  }
}

function russianForm(count: number): string {
  const ten = count % 10;
  const hundred = count % 100;
  if (ten === 1 && hundred !== 11) return 'диалог';
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return 'диалога';
  return 'диалогов';
}
