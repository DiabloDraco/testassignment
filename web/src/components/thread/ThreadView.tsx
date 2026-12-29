import { authorName } from '@chat/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAttachments } from '../../hooks/use-attachments';
import { useEscape } from '../../hooks/use-escape';
import { useOpenConversation } from '../../hooks/use-open-conversation';
import { useReply } from '../../hooks/use-reply';
import { useChat, useChatState } from '../../stores/chat-store';
import { useT } from '../../stores/settings-store';
import { AttachDialog } from '../composer/AttachDialog';
import { Composer } from '../composer/Composer';
import { ReplyBar } from '../composer/ReplyBar';
import { PeerProfile } from '../profile/PeerProfile';
import { MessageList } from './MessageList';
import { ThreadHeader } from './ThreadHeader';
import { ThreadLoading } from './ThreadLoading';

export function ThreadView({ id }: { id: string }) {
  const t = useT();
  const { client, me } = useChat();
  const navigate = useNavigate();
  const { missing } = useOpenConversation(id);
  const conversation = useChatState((state) =>
    state.conversations?.find((c) => c.id === id),
  );
  const thread = useChatState((state) => state.threads[id]);
  const [profileOpen, setProfileOpen] = useState(false);
  const attachments = useAttachments(id);
  const { replyTo, start: startReply, cancel: cancelReply } = useReply(thread);

  useEscape(() => (replyTo ? cancelReply() : void navigate('/')));

  // Диалог был на экране и исчез: его удалили здесь или на другом устройстве
  const shown = useRef(false);
  useEffect(() => {
    if (conversation) shown.current = true;
    else if (shown.current) void navigate('/', { replace: true });
  }, [conversation, navigate]);

  if (missing) {
    return (
      <main className="placeholder">
        <p>{t('Такого диалога нет')}</p>
        <Link to="/">{t('К списку диалогов')}</Link>
      </main>
    );
  }

  return (
    <main className="thread" {...attachments.dropZone}>
      <ThreadHeader
        conversation={conversation}
        onProfile={() => setProfileOpen(true)}
      />
      {profileOpen && conversation && (
        <PeerProfile
          conversation={conversation}
          onClose={() => setProfileOpen(false)}
        />
      )}
      {thread && conversation ? (
        <>
          <MessageList
            conversation={conversation}
            thread={thread}
            onReply={startReply}
          />
          <Composer
            draftKey={`${me.id}:${id}`}
            reply={
              replyTo && (
                <ReplyBar
                  message={replyTo}
                  author={authorName(conversation, replyTo, me)}
                  onCancel={cancelReply}
                />
              )
            }
            replyId={replyTo?.id}
            onSend={(text) => {
              client.send(id, text, replyTo);
              cancelReply();
            }}
            onRecorded={(draft) => {
              void client.sendAttachments(id, [draft], '', replyTo);
              cancelReply();
            }}
            onFiles={attachments.pick}
            onTyping={() => client.notifyTyping(id)}
          />
          {attachments.dragging && (
            <p className="drop-hint">{t('Отпустите, чтобы прикрепить')}</p>
          )}
          {attachments.prepared && (
            <AttachDialog
              prepared={attachments.prepared}
              onSend={(caption) => {
                attachments.send(caption, replyTo);
                cancelReply();
              }}
              onCancel={attachments.cancel}
            />
          )}
        </>
      ) : (
        <ThreadLoading id={id} />
      )}
    </main>
  );
}
