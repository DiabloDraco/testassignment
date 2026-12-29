import { eventText } from './groups';
import { getLanguage, type Language, t } from './i18n';
import type { Conversation, Message } from './types';

// en-GB: 24 часа и день перед месяцем, как в двух других языках
const LOCALES: Record<Language, string> = { ru: 'ru', uz: 'uz', en: 'en-GB' };

const createFormats = (locale: string) => ({
  time: new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }),
  dayMonth: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }),
  shortDate: new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
  }),
  fullDate: new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
  decimal: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
});

// Создавать их дорого, а нужны они в каждом сообщении
const cache: Partial<Record<Language, ReturnType<typeof createFormats>>> = {};
const formats = () => {
  const language = getLanguage();
  return (cache[language] ??= createFormats(LOCALES[language]));
};

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const daysAgo = (date: Date, now: Date) =>
  Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

export const formatTime = (iso: string) => formats().time.format(new Date(iso));

/** Разделитель между днями в переписке. */
export function formatDay(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const days = daysAgo(date, now);
  if (days === 0) return t('Сегодня');
  if (days === 1) return t('Вчера');
  const { dayMonth, fullDate } = formats();
  return (
    date.getFullYear() === now.getFullYear() ? dayMonth : fullDate
  ).format(date);
}

/** Время в списке диалогов: сегодня показываем часы, раньше показываем дату. */
export function formatListTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const days = daysAgo(date, now);
  if (days === 0) return formats().time.format(date);
  if (days === 1) return t('вчера');
  return formats().shortDate.format(date);
}

export function formatPresence(
  user: { online: boolean; lastSeenAt: string | null },
  now = new Date(),
): string {
  if (user.online) return t('в сети');
  if (!user.lastSeenAt) return t('не в сети');
  const days = daysAgo(new Date(user.lastSeenAt), now);
  const time = formatTime(user.lastSeenAt);
  if (days === 0) return t('в сети сегодня в {time}', { time });
  if (days === 1) return t('в сети вчера в {time}', { time });
  return t('в сети {date}', {
    date: formats().dayMonth.format(new Date(user.lastSeenAt)),
  });
}

/** 65 секунд превращает в «1:05». */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function formatSize(bytes: number): string {
  const { decimal } = formats();
  if (bytes < 1024) return t('{size} Б', { size: bytes });
  if (bytes < 1024 ** 2)
    return t('{size} КБ', { size: decimal.format(bytes / 1024) });
  return t('{size} МБ', { size: decimal.format(bytes / 1024 ** 2) });
}

/** Сообщение одной строкой: для списка диалогов. */
export function messagePreview({
  text,
  attachment,
  event,
}: Pick<Message, 'text' | 'attachment'> &
  Partial<Pick<Message, 'event'>>): string {
  if (event) return eventText(event) ?? text;
  if (!attachment) return text;
  const label = {
    image: t('Фото'),
    video: t('Видео'),
    voice: t('Голосовое сообщение'),
    circle: t('Видеосообщение'),
    file: attachment.name,
  }[attachment.kind];
  return text ? `${label}: ${text}` : label;
}

/** Имя диалога. «Избранное» называем сами: сервер знает только русский. */
export const chatName = ({
  saved,
  peer,
}: Pick<Conversation, 'saved' | 'peer'>): string =>
  saved ? t('Избранное') : peer.displayName;

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase() ?? '')
    .join('');
