import { getLanguage, type Language } from '@chat/shared';

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const FORMS: Record<Language, Forms> = {
  ru: { one: 'диалог', few: 'диалога', other: 'диалогов' },
  uz: { other: 'ta suhbat' },
  en: { one: 'chat', other: 'chats' },
};

/** 1 диалог, 2 диалога, 5 диалогов */
export function countLabel(count: number): string {
  const language = getLanguage();
  const forms = FORMS[language];
  const rule = new Intl.PluralRules(language).select(count);
  return `${count} ${forms[rule] ?? forms.other}`;
}
