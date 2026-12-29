import { messagePreview, type Quote as QuoteData } from '@chat/shared';
import { useT } from '../../stores/settings-store';

interface Props {
  quote: QuoteData;
  author: string;
}

/** Чьё сообщение и о чём оно: в самом ответе и над полем ввода. */
export function Quote({ quote, author }: Props) {
  // Подпись к вложению зависит от языка
  useT();
  return (
    <>
      <span className="quote-name">{author}</span>
      <span className="quote-text">{messagePreview(quote)}</span>
    </>
  );
}
