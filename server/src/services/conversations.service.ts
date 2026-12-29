import { col, fn, Op, QueryTypes, type Sequelize } from 'sequelize';
import { Conversation, Message, Participant, User } from '../models/index.js';
import type { ClearConversationDto } from '../schemas/conversations.schema.js';
import { badRequest, notFound } from '../utils/http-error.js';
import {
  type MessageView,
  toMessage,
  withDetails,
} from '../utils/message-view.js';
import type { AttachmentsService } from './attachments.service.js';
import {
  avatarUrl,
  type PublicUser,
  type UsersService,
} from './users.service.js';

export interface GroupView {
  /** Создатель. null, если его аккаунта больше нет */
  ownerId: string | null;
  /** От давних к новым */
  members: PublicUser[];
}

export interface ConversationView {
  id: string;
  /** «Избранное»: диалог с самим собой */
  saved: boolean;
  /**
   * С кем диалог. У группы здесь её название и фото: так её покажут
   * и приложения, которые о группах не знают
   */
  peer: PublicUser;
  /** null у личных диалогов */
  group: GroupView | null;
  lastMessage: MessageView | null;
  unreadCount: number;
  /** До какого сообщения дочитал собеседник, а в группе хоть кто-нибудь */
  peerLastReadId: number;
}

/** Под этим именем «Избранное» видно и в приложениях, которые о нём не знают */
const FAVORITES_PEER = {
  displayName: 'Избранное',
  avatarUrl: null,
  online: false,
  lastSeenAt: null,
};

const groupAsPeer = ({ id, name, avatarId }: Conversation): PublicUser => ({
  id,
  username: '',
  displayName: name ?? '',
  avatarUrl: avatarUrl(avatarId),
  online: false,
  lastSeenAt: null,
});

function partition<T>(items: T[], matches: (item: T) => boolean): [T[], T[]] {
  const yes: T[] = [];
  const no: T[] = [];
  for (const item of items) (matches(item) ? yes : no).push(item);
  return [yes, no];
}

/** Диалоги: список, открытие, очистка, отметка о прочтении. */
export class ConversationsService {
  constructor(
    private readonly db: Sequelize,
    private readonly users: UsersService,
    private readonly attachments: AttachmentsService,
  ) {}

  /** Группы и диалоги, в которых уже есть сообщения, от свежих к старым. */
  async listConversations(userId: string): Promise<ConversationView[]> {
    const views = await this.queryConversations(userId);
    return views
      .filter((view) => view.lastMessage || view.group)
      .sort((a, b) => (b.lastMessage?.id ?? 0) - (a.lastMessage?.id ?? 0));
  }

  /** Как группа выглядит сейчас: одинаково для всех участников. */
  async describeGroup(id: string) {
    const [group, participants] = await Promise.all([
      Conversation.findByPk(id, { rejectOnEmpty: true }),
      this.findParticipants([id]),
    ]);
    return {
      conversationId: id,
      name: group.name ?? '',
      avatarUrl: avatarUrl(group.avatarId),
      ...this.toGroup(group, participants),
    };
  }

  async getConversation(userId: string, id: string): Promise<ConversationView> {
    const [view] = await this.queryConversations(userId, id);
    if (!view) throw notFound('Диалог не найден');
    return view;
  }

  /** Диалог с самим собой служит «Избранным», в нём один участник. */
  async openDirect(userId: string, peerId: string): Promise<ConversationView> {
    if (!(await this.users.findById(peerId))) {
      throw notFound('Пользователь не найден');
    }

    const directKey = [userId, peerId].sort().join(':');
    const id = await this.db.transaction(async (transaction) => {
      // Оба могли нажать «написать» одновременно: второй получит тот же диалог
      const options = { ignoreDuplicates: true, transaction };
      await Conversation.bulkCreate([{ directKey }], options);
      const conversation = await Conversation.findOne({
        where: { directKey },
        rejectOnEmpty: true,
        transaction,
      });
      await Participant.bulkCreate(
        [...new Set([userId, peerId])].map((id) => ({
          conversationId: conversation.id,
          userId: id,
        })),
        options,
      );
      return conversation.id;
    });
    return this.getConversation(userId, id);
  }

  /**
   * Удаляет всю переписку у себя или у обоих. Сам диалог остаётся пустым:
   * в списке его не видно, пока кто-нибудь снова не напишет.
   * @returns у кого переписка должна исчезнуть с экрана
   */
  async clearConversation(
    userId: string,
    { conversationId, forEveryone }: ClearConversationDto,
  ): Promise<{ recipients: string[] }> {
    const participants = await this.participantIds(userId, conversationId);
    if (
      await Conversation.count({
        where: { id: conversationId, directKey: null },
      })
    ) {
      throw badRequest('Из группы можно только выйти');
    }
    const fileIds = await this.db.transaction(async (transaction) => {
      const messages = await Message.findAll({
        attributes: ['id', 'attachment', 'hiddenFor'],
        where: { conversationId },
        order: [['id', 'ASC']],
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      // Если каждый удалил у себя, хранить сообщение больше не для кого
      const [erased, kept] = partition(
        messages,
        ({ hiddenFor }) =>
          forEveryone ||
          participants.every((id) => id === userId || hiddenFor.includes(id)),
      );
      await Message.update(
        { hiddenFor: fn('array_append', col('hidden_for'), userId) },
        {
          where: {
            id: kept
              .filter(({ hiddenFor }) => !hiddenFor.includes(userId))
              .map(({ id }) => id),
          },
          transaction,
        },
      );
      await Message.destroy({
        where: { id: erased.map(({ id }) => id) },
        transaction,
      });
      return this.attachments.releaseAll(transaction, erased);
    });
    await Promise.all(fileIds.map((id) => this.attachments.removeFile(id)));
    return { recipients: forEveryone ? participants : [userId] };
  }

  /** Сдвигает отметку о прочтении только вперёд и не дальше последнего сообщения. */
  async markRead(
    userId: string,
    conversationId: string,
    messageId: number,
  ): Promise<{ lastReadId: number; recipients: string[] }> {
    const recipients = await this.participantIds(userId, conversationId);
    const last = await Message.findOne({
      attributes: ['id'],
      where: { conversationId },
      order: [['id', 'DESC']],
    });
    const readId = String(Math.min(messageId, Number(last?.id ?? 0)));
    const mine = { conversationId, userId };
    await Participant.update(
      { lastReadMessageId: readId },
      { where: { ...mine, lastReadMessageId: { [Op.lt]: readId } } },
    );
    const { lastReadMessageId } = await Participant.findOne({
      where: mine,
      rejectOnEmpty: true,
    });
    return { lastReadId: Number(lastReadMessageId), recipients };
  }

  /** Участники диалога или группы. Чужой диалог выглядит так же, как несуществующий. */
  async participantIds(
    userId: string,
    conversationId: string,
  ): Promise<string[]> {
    const rows = await Participant.findAll({ where: { conversationId } });
    const ids = rows.map((row) => row.userId);
    if (!ids.includes(userId)) throw notFound('Диалог не найден');
    return ids;
  }

  private async queryConversations(
    userId: string,
    conversationId: string | null = null,
  ): Promise<ConversationView[]> {
    // Счётчик и последнее сообщение одним запросом: они должны сходиться
    const summaries = await this.db.query<{
      id: string;
      unreadCount: number;
      lastMessageId: string | null;
    }>(
      `SELECT mine.conversation_id AS id,
              (SELECT COUNT(*)::int FROM messages m
                WHERE m.conversation_id = mine.conversation_id
                  AND m.id > GREATEST(mine.last_read_message_id,
                                  mine.joined_message_id)
                  AND m.sender_id <> $1
                  AND $1 <> ALL (m.hidden_for)) AS "unreadCount",
              (SELECT m.id FROM messages m
                WHERE m.conversation_id = mine.conversation_id
                  AND $1 <> ALL (m.hidden_for)
                ORDER BY m.id DESC LIMIT 1) AS "lastMessageId"
       FROM conversation_participants mine
       WHERE mine.user_id = $1
         AND ($2::uuid IS NULL OR mine.conversation_id = $2)`,
      { bind: [userId, conversationId], type: QueryTypes.SELECT },
    );
    const ids = summaries.map(({ id }) => id);
    const [conversations, participants, messages] = await Promise.all([
      Conversation.findAll({ where: { id: ids } }),
      this.findParticipants(ids),
      Message.findAll({
        where: {
          id: summaries.flatMap(({ lastMessageId }) => lastMessageId ?? []),
        },
        include: withDetails(userId),
      }),
    ]);
    const lastMessages = new Map(messages.map((item) => [item.id, item]));

    const byId = new Map(conversations.map((item) => [item.id, item]));
    const membersOf = Map.groupBy(participants, (item) => item.conversationId);

    return summaries.flatMap(({ id, unreadCount, lastMessageId }) => {
      const conversation = byId.get(id);
      const members = membersOf.get(id);
      // Пока читали, группу могли удалить
      if (!conversation || !members) return [];
      const others = members.filter((member) => member.userId !== userId);
      const isGroup = conversation.directKey === null;
      const saved = !isGroup && others.length === 0;
      const last = lastMessageId && lastMessages.get(lastMessageId);
      return {
        id,
        saved,
        peer: isGroup
          ? groupAsPeer(conversation)
          : {
              ...this.users.toPublic((others[0] ?? members[0]).user!),
              ...(saved && FAVORITES_PEER),
            },
        group: isGroup ? this.toGroup(conversation, members) : null,
        lastMessage: last ? toMessage(last) : null,
        unreadCount,
        // Своё сообщение себе прочитано сразу
        peerLastReadId: saved
          ? Number.MAX_SAFE_INTEGER
          : Math.max(
              0,
              ...others.map((member) => Number(member.lastReadMessageId)),
            ),
      };
    });
  }

  private findParticipants(conversationId: string[]): Promise<Participant[]> {
    return Participant.findAll({
      where: { conversationId },
      include: { model: User, as: 'user', required: true },
      order: ['joinedMessageId', 'userId'],
    });
  }

  private toGroup(
    { ownerId }: Conversation,
    participants: Participant[],
  ): GroupView {
    return {
      ownerId,
      members: participants.map(({ user }) => this.users.toPublic(user!)),
    };
  }
}
