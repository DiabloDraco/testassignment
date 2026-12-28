import { dictionary } from './dictionary';

export type Language = 'ru' | 'uz' | 'en';
/** Надпись, у которой есть перевод */
export type Phrase = keyof typeof dictionary;

/** Каждый язык назван на нём самом, чтобы свой узнал любой */
export const LANGUAGES: [Language, string][] = [
  ['ru', 'Русский'],
  ['uz', 'O‘zbekcha'],
  ['en', 'English'],
];

let language: Language = 'ru';

export const getLanguage = () => language;

export function setLanguage(next: Language): void {
  language = next;
}

/** Надпись на выбранном языке. {слова} заменяются значениями. */
export function t(
  phrase: Phrase,
  values: Record<string, string | number> = {},
): string {
  const text =
    language === 'ru' ? phrase : dictionary[phrase][language === 'uz' ? 0 : 1];
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    String(values[name] ?? match),
  );
}

/** Ответ сервера. Незнакомый текст показываем как есть. */
export const translateError = (message: string): string =>
  Object.hasOwn(dictionary, message) ? t(message as Phrase) : message;
