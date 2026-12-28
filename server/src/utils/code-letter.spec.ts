import { codeLetter, LETTER_LANGUAGES } from './code-letter.js';

it('в письме на любом языке есть код', () => {
  for (const language of LETTER_LANGUAGES) {
    const { subject, text, html } = codeLetter('012345', language);
    for (const part of [subject, text, html]) expect(part).toContain('012345');
  }
});
