import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import type { Sequelize, Transaction } from 'sequelize';
import {
  Avatar,
  Conversation,
  Folder,
  FolderItem,
  Message,
  Participant,
  User,
} from '../models/index.js';
import {
  type CreateGroupDto,
  MAX_GROUP_MEMBERS,
} from '../schemas/groups.schema.js';
import { describeEvent, type GroupEvent } from '../utils/group-event.js';
import { badRequest, forbidden, notFound } from '../utils/http-error.js';
import { readImage } from '../utils/image-type.js';
import {
  type MessageView,
  toMessage,
  withDetails,
} from '../utils/message-view.js';
import type { AttachmentsService } from './attachments.service.js';
import type {
  ConversationsService,
  ConversationView,
  GroupView,
} from './conversations.service.js';

export interface GroupUpdate extends GroupView {
  conversationId: string;
  name: string;
  avatarUrl: string | null;
}

/** Группа, которую держит транзакция: две правки сразу не пройдут. */
interface LockedGroup {
  group: Conversation;
  /** Участники, от давних к новым */
  members: Participant[];
  transaction: Transaction;
}

type EventDetails = Omit<GroupEvent, 'actor'>;

/**
 * Группы: создание, название, фото, участники. Добавлять людей может любой
 * участник, остальным распоряжается создатель.
 */
export class GroupsService {
  /** Что и кому показать: сокеты рассылают это участникам. */
  readonly events = new EventEmitter<{
    message: [recipients: string[], MessageView];
    updated: [recipients: string[], GroupUpdate];
    /** Группа пропала из списка: вышли, исключили или её удалили */
    closed: [recipients: string[], conversationId: string];
  }>();

  constructor(
    private readonly db: Sequelize,
    private readonly conversations: ConversationsService,
    private readonly attachments: AttachmentsService,
  ) {}

  async create(
    userId: string,
    { name, userIds }: CreateGroupDto,
  ): Promise<ConversationView> {
    const others = new Set(userIds);
    others.delete(userId);
    if (others.size === 0) throw badRequest('Выберите участников');
    assertFits(others.size + 1);

    const { id, message } = await this.db.transaction(async (transaction) => {
      await findPeople(transaction, [...others]);
      const group = await Conversation.create(
        { directKey: null, name, ownerId: userId },
        { transaction },
      );
      await Participant.bulkCreate(
        [userId, ...others].map((id) => ({
          conversationId: group.id,
          userId: id,
        })),
        { transaction },
      );
      const message = await this.log(transaction, group.id, userId, {
        type: 'created',
        title: name,
      });
      return { id: group.id, message };
    });
    this.events.emit('message', [userId, ...others], message);
    return this.conversations.getConversation(userId, id);
  }

  async rename(
    userId: string,
    id: string,
    name: string,
  ): Promise<ConversationView> {
    await this.change(userId, id, async ({ group, transaction }) => {
      assertOwner(group, userId);
      if (group.name === name) return null;
      await group.update({ name }, { transaction });
      return { type: 'renamed', title: name };
    });
    return this.conversations.getConversation(userId, id);
  }

  /** @param data картинка или null, чтобы убрать фото */
  async setAvatar(
    userId: string,
    id: string,
    data: unknown,
  ): Promise<ConversationView> {
    const image = data === null ? null : readImage(data);
    await this.change(userId, id, async ({ group, transaction }) => {
      assertOwner(group, userId);
      if (!image && !group.avatarId) return null;
      await Avatar.destroy({ where: { conversationId: id }, transaction });
      const avatar =
        image &&
        (await Avatar.create(
          { conversationId: id, ...image },
          { transaction },
        ));
      await group.update({ avatarId: avatar?.id ?? null }, { transaction });
      return { type: avatar ? 'photo' : 'photo-removed' };
    });
    return this.conversations.getConversation(userId, id);
  }

  async addMembers(
    userId: string,
    id: string,
    userIds: string[],
  ): Promise<ConversationView> {
    await this.change(userId, id, async ({ members, transaction }) => {
      const known = new Set(members.map((member) => member.userId));
      const fresh = [...new Set(userIds)].filter((item) => !known.has(item));
      if (fresh.length === 0) return null;
      assertFits(known.size + fresh.length);
      const people = await findPeople(transaction, fresh);
      const last = await Message.findOne({
        attributes: ['id'],
        where: { conversationId: id },
        order: [['id', 'DESC']],
        transaction,
      });
      await Participant.bulkCreate(
        fresh.map((userId) => ({
          conversationId: id,
          userId,
          joinedMessageId: last?.id ?? '0',
        })),
        { transaction },
      );
      return {
        type: 'added',
        people: people.map(({ displayName }) => displayName),
      };
    });
    return this.conversations.getConversation(userId, id);
  }

  /** Выйти самому или исключить другого. Группа без участников исчезает. */
  async removeMember(
    userId: string,
    id: string,
    targetId: string,
  ): Promise<void> {
    const leaving = userId === targetId;
    let fileIds: string[] = [];
    await this.change(userId, id, async (locked) => {
      const { group, members, transaction } = locked;
      if (!leaving) assertOwner(group, userId);
      const target = members.find((member) => member.userId === targetId);
      if (!target) throw notFound('Участник не найден');
      if (members.length === 1) {
        fileIds = await this.erase(locked);
        return null;
      }
      const [person] = await findPeople(transaction, [targetId]);
      await target.destroy({ transaction });
      await forgetInFolders(transaction, targetId, id);
      if (group.ownerId === targetId) {
        const heir = members.find((member) => member !== target)!;
        await group.update({ ownerId: heir.userId }, { transaction });
      }
      return leaving
        ? { type: 'left' }
        : { type: 'removed', people: [person.displayName] };
    });
    await this.removeFiles(fileIds);
    this.events.emit('closed', [targetId], id);
  }

  /** Удаляет группу у всех вместе с перепиской и файлами. */
  async remove(userId: string, id: string): Promise<void> {
    const { fileIds, recipients } = await this.db.transaction(
      async (transaction) => {
        const locked = await this.lock(transaction, userId, id);
        assertOwner(locked.group, userId);
        return {
          fileIds: await this.erase(locked),
          recipients: locked.members.map((member) => member.userId),
        };
      },
    );
    await this.removeFiles(fileIds);
    this.events.emit('closed', recipients, id);
  }

  /**
   * Меняет группу и рассказывает об этом участникам.
   * @param apply вернёт, что записать в ленту, или null, если менять нечего
   */
  private async change(
    userId: string,
    id: string,
    apply: (locked: LockedGroup) => Promise<EventDetails | null>,
  ): Promise<void> {
    const message = await this.db.transaction(async (transaction) => {
      const event = await apply(await this.lock(transaction, userId, id));
      return event && this.log(transaction, id, userId, event);
    });
    if (!message) return;
    const update = await this.conversations.describeGroup(id);
    const recipients = update.members.map((member) => member.id);
    // Сначала состав и название: сообщение опирается уже на них
    this.events.emit('updated', recipients, update);
    this.events.emit('message', recipients, message);
  }

  /** Чужая группа выглядит так же, как несуществующая. */
  private async lock(
    transaction: Transaction,
    userId: string,
    id: string,
  ): Promise<LockedGroup> {
    const group = await Conversation.findOne({
      where: { id, directKey: null },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    const members = await Participant.findAll({
      where: { conversationId: id },
      order: ['joinedMessageId', 'userId'],
      transaction,
    });
    if (!group || !members.some((member) => member.userId === userId)) {
      throw notFound('Группа не найдена');
    }
    return { group, members, transaction };
  }

  private async log(
    transaction: Transaction,
    conversationId: string,
    userId: string,
    details: EventDetails,
  ): Promise<MessageView> {
    const actor = await User.findByPk(userId, {
      rejectOnEmpty: true,
      transaction,
    });
    const event = { ...details, actor: actor.displayName };
    const { id } = await Message.create(
      {
        conversationId,
        senderId: userId,
        clientId: randomUUID(),
        text: describeEvent(event),
        event,
      },
      { transaction },
    );
    const message = await Message.findByPk(id, {
      include: withDetails(userId),
      rejectOnEmpty: true,
      transaction,
    });
    return toMessage(message);
  }

  /** @returns файлы, которые после транзакции надо стереть с диска */
  private async erase({ group, transaction }: LockedGroup): Promise<string[]> {
    const messages = await Message.findAll({
      attributes: ['id', 'attachment'],
      where: { conversationId: group.id },
      transaction,
    });
    await Message.destroy({ where: { conversationId: group.id }, transaction });
    const fileIds = await this.attachments.releaseAll(transaction, messages);
    await group.destroy({ transaction });
    return fileIds;
  }

  private async removeFiles(ids: string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.attachments.removeFile(id)));
  }
}

function assertOwner({ ownerId }: Conversation, userId: string): void {
  if (ownerId !== userId) {
    throw forbidden('Это может сделать только создатель группы');
  }
}

function assertFits(count: number): void {
  if (count > MAX_GROUP_MEMBERS) {
    throw badRequest(
      `В группе может быть не больше ${MAX_GROUP_MEMBERS} участников`,
    );
  }
}

async function findPeople(
  transaction: Transaction,
  ids: string[],
): Promise<User[]> {
  const people = await User.findAll({ where: { id: ids }, transaction });
  if (people.length !== ids.length) throw notFound('Пользователь не найден');
  return people;
}

/** Группа, из которой вышли, не должна остаться в личных папках. */
async function forgetInFolders(
  transaction: Transaction,
  userId: string,
  conversationId: string,
): Promise<void> {
  const folders = await Folder.findAll({ where: { userId }, transaction });
  await FolderItem.destroy({
    where: { conversationId, folderId: folders.map(({ id }) => id) },
    transaction,
  });
}
