import { Op, type Sequelize, type Transaction } from 'sequelize';
import { Conversation, Message, Participant, User } from '../models/index.js';
import type { AttachmentKind } from '../schemas/attachments.schema.js';
import type { HistoryDto } from '../schemas/conversations.schema.js';
import {
  type DeleteMessageDto,
  type ForwardMessageDto,
  MAX_MESSAGE_LENGTH,
  type SendMessageDto,
} from '../schemas/messages.schema.js';
import { badRequest, forbidden, notFound } from '../utils/http-error.js';
import {
  type MessageView,
  toMessage,
  visibleTo,
  withDetails,
} from '../utils/message-view.js';
import type { AttachmentsService } from './attachments.service.js';
import type { ConversationsService } from './conversations.service.js';

interface SavedMessage {
  message: MessageView;
  recipients: string[];
  /** false: повторная отправка уже сохранённого сообщения */
  created: boolean;
}

/** Что лежит на вкладках профиля */
const ATTACHMENT_GROUPS: Record<
  NonNullable<HistoryDto['attachments']>,
  AttachmentKind[]
> = {
  media: ['image', 'video'],
  files: ['file'],
  voice: ['voice', 'circle'],
};

/** Сообщения: история, отправка, пересылка, удаление. */
export class MessagesService {
  constructor(
    private readonly db: Sequelize,
    private readonly conversations: ConversationsService,
    private readonly attachments: AttachmentsService,
  ) {}

  async history(
    userId: string,
    conversationId: string,
    { before, limit, attachments }: HistoryDto,
  ): Promise<{ messages: MessageView[]; hasMore: boolean }> {
    await this.conversations.participantIds(userId, conversationId);
    // Берём на одну строку больше, чтобы узнать, есть ли что грузить дальше
    const rows = await Message.findAll({
      where: {
        conversationId,
        ...(before && { id: { [Op.lt]: String(before) } }),
        ...(attachments && {
          attachment: { kind: { [Op.in]: ATTACHMENT_GROUPS[attachments] } },
        }),
        ...visibleTo(userId),
      },
      include: withDetails(userId),
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
    return {
      messages: rows.slice(0, limit).reverse().map(toMessage),
      hasMore: rows.length > limit,
    };
  }

  async saveMessage(
    senderId: string,
    dto: SendMessageDto,
  ): Promise<SavedMessage> {
    const { conversationId, clientId, text, attachmentId, replyToId } = dto;
    if (!text && !attachmentId) {
      throw badRequest(`Сообщение: от 1 до ${MAX_MESSAGE_LENGTH} символов`);
    }
    const recipients = await this.conversations.participantIds(
      senderId,
      conversationId,
    );
    const saved = await this.db.transaction(async (transaction) =>
      this.insertMessage(transaction, {
        conversationId,
        senderId,
        clientId,
        text,
        attachment: attachmentId
          ? await this.attachments.claim(transaction, senderId, attachmentId)
          : null,
        forwardedFrom: null,
        replyToId: replyToId ? String(replyToId) : null,
      }),
    );
    return { ...saved, recipients };
  }

  /** Копирует видимое человеку сообщение в другой его диалог. */
  async forwardMessage(
    userId: string,
    { messageId, conversationId, clientId }: ForwardMessageDto,
  ): Promise<SavedMessage> {
    const targetId =
      conversationId ??
      (await this.conversations.openDirect(userId, userId)).id;
    const recipients = await this.conversations.participantIds(
      userId,
      targetId,
    );
    const saved = await this.db.transaction(async (transaction) => {
      // Замок не даёт стереть исходное сообщение вместе с файлом, пока копируем
      const { message: source } = await this.lockMessage(
        transaction,
        userId,
        messageId,
        transaction.LOCK.SHARE,
      );
      const author = await User.findByPk(source.senderId, {
        rejectOnEmpty: true,
        transaction,
      });
      return this.insertMessage(transaction, {
        conversationId: targetId,
        senderId: userId,
        clientId,
        text: source.text,
        attachment: source.attachment,
        forwardedFrom: source.forwardedFrom ?? author.displayName,
        replyToId: null,
      });
    });
    return { ...saved, recipients };
  }

  /**
   * Удаляет у себя или у всех. Как в Telegram, у всех можно удалить
   * и сообщение собеседника, а в группе чужое удаляет только её создатель.
   * @returns у кого сообщение должно исчезнуть с экрана
   */
  async deleteMessage(
    userId: string,
    { messageId, forEveryone }: DeleteMessageDto,
  ): Promise<{ conversationId: string; recipients: string[] }> {
    const { fileId, ...result } = await this.db.transaction(
      async (transaction) => {
        const { message, participants } = await this.lockMessage(
          transaction,
          userId,
          messageId,
          transaction.LOCK.UPDATE,
        );
        const { attachment, conversationId } = message;
        if (forEveryone && message.senderId !== userId) {
          await assertMayErase(transaction, userId, conversationId);
        }
        const hiddenFor = [...message.hiddenFor, userId];
        let fileId: string | null = null;
        // Если каждый удалил у себя, хранить сообщение больше не для кого
        if (forEveryone || participants.every((id) => hiddenFor.includes(id))) {
          await message.destroy({ transaction });
          if (attachment) {
            fileId = await this.attachments.release(transaction, attachment);
          }
        } else {
          await message.update({ hiddenFor }, { transaction });
        }
        return {
          conversationId,
          recipients: forEveryone ? participants : [userId],
          fileId,
        };
      },
    );
    if (fileId) await this.attachments.removeFile(fileId);
    return result;
  }

  /** Находит сообщение, которое человеку видно, и держит до конца транзакции. */
  private async lockMessage(
    transaction: Transaction,
    userId: string,
    messageId: number,
    lock: Transaction['LOCK']['SHARE' | 'UPDATE'],
  ): Promise<{ message: Message; participants: string[] }> {
    const message = await Message.findOne({
      where: { id: String(messageId), event: null, ...visibleTo(userId) },
      lock,
      transaction,
    });
    const rows = message
      ? await Participant.findAll({
          where: { conversationId: message.conversationId },
          transaction,
        })
      : [];
    const participants = rows.map((row) => row.userId);
    if (!message || !participants.includes(userId)) {
      throw notFound('Сообщение не найдено');
    }
    return { message, participants };
  }

  private async insertMessage(
    transaction: Transaction,
    draft: Pick<
      Message,
      | 'conversationId'
      | 'senderId'
      | 'clientId'
      | 'text'
      | 'attachment'
      | 'forwardedFrom'
      | 'replyToId'
    >,
  ): Promise<{ message: MessageView; created: boolean }> {
    const { conversationId, senderId, clientId, replyToId } = draft;
    // Исходное сообщение могли удалить, пока писали ответ: тогда просто
    // отправляем без цитаты. Замок не даёт ему исчезнуть до конца вставки
    const quoted =
      replyToId &&
      (await Message.findOne({
        attributes: ['id'],
        where: {
          id: replyToId,
          conversationId,
          event: null,
          ...visibleTo(senderId),
        },
        lock: transaction.LOCK.KEY_SHARE,
        transaction,
      }));
    // Уникальность (sender_id, client_id) не даст сохранить повтор
    const [inserted] = await Message.bulkCreate(
      [{ ...draft, replyToId: quoted ? quoted.id : null }],
      { ignoreDuplicates: true, returning: ['id'], transaction },
    );
    const message = await Message.findOne({
      where: { senderId, clientId },
      include: withDetails(senderId),
      rejectOnEmpty: true,
      transaction,
    });
    return { message: toMessage(message), created: Boolean(inserted.id) };
  }
}

async function assertMayErase(
  transaction: Transaction,
  userId: string,
  conversationId: string,
): Promise<void> {
  const { directKey, ownerId } = await Conversation.findByPk(conversationId, {
    rejectOnEmpty: true,
    transaction,
  });
  if (directKey === null && ownerId !== userId) {
    throw forbidden('Чужое сообщение может удалить только создатель группы');
  }
}
