import { messagePreview, type Quote as QuoteData } from '@chat/shared';
import { useChat } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';

interface Props {
  quote: QuoteData;
  peerName: string;
}

/** Чьё сообщение и о чём оно: в самом ответе и над полем ввода. */
export function Quote({ quote, peerName }: Props) {
  const { me } = useChat();
  // Подпись к вложению зависит от языка
  useT();
  return (
    <>
      <span className="quote-name">
        {quote.senderId === me.id ? me.displayName : peerName}
      </span>
      <span className="quote-text">{messagePreview(quote)}</span>
    </>
  );
}
