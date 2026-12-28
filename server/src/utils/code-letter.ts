export const LETTER_LANGUAGES = ['ru', 'uz', 'en'] as const;
export type LetterLanguage = (typeof LETTER_LANGUAGES)[number];

const TEXTS: Record<
  LetterLanguage,
  { subject: string; lead: string; note: string }
> = {
  ru: {
    subject: 'Код для чата',
    lead: 'Введите этот код, чтобы закончить регистрацию в чате:',
    note: 'Код действует 10 минут. Если вы не регистрировались, просто удалите это письмо.',
  },
  uz: {
    subject: 'Chat uchun kod',
    lead: 'Chatda ro‘yxatdan o‘tishni yakunlash uchun ushbu kodni kiriting:',
    note: 'Kod 10 daqiqa amal qiladi. Agar siz ro‘yxatdan o‘tmagan bo‘lsangiz, bu xatni o‘chirib tashlang.',
  },
  en: {
    subject: 'Your chat code',
    lead: 'Enter this code to finish signing up for the chat:',
    note: 'The code is valid for 10 minutes. If you did not sign up, just delete this email.',
  },
};

export interface Letter {
  subject: string;
  text: string;
  html: string;
}

/**
 * Имя из анкеты сюда не попадает: иначе через форму регистрации можно было бы
 * слать чужим людям письма со своим текстом.
 */
export function codeLetter(code: string, language: LetterLanguage): Letter {
  const { subject, lead, note } = TEXTS[language];
  return {
    subject: `${subject}: ${code}`,
    text: `${lead}\n\n${code}\n\n${note}\n`,
    html: `<div lang="${language}" style="max-width:420px;margin:0 auto;padding:24px;font:16px/1.5 sans-serif;color:#111">
<p>${lead}</p>
<p style="padding:16px;border-radius:12px;background:#eef4fb;font-size:32px;font-weight:700;letter-spacing:8px;text-align:center">${code}</p>
<p style="color:#707579;font-size:14px">${note}</p>
</div>`,
  };
}
