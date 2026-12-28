import type { Conversation } from '@chat/shared';
import { Avatar } from './Avatar';
import { BookmarkIcon } from './icons';

/** У «Избранного» вместо фото закладка. */
export function ConversationAvatar({
  conversation: { saved, peer },
}: {
  conversation: Conversation;
}) {
  if (!saved) return <Avatar user={peer} />;
  return (
    <span className="avatar saved" aria-hidden="true">
      <BookmarkIcon />
    </span>
  );
}
