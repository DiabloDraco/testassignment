import { randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { readConfig } from '../src/config/config.js';
import { upgradeTables } from '../src/config/upgrade.js';
import { unavailable } from '../src/utils/http-error.js';
import { type ChatServer, createChatServer } from '../src/server.js';
import { encryptExisting } from '../src/services/encrypt-existing.js';
import { Cipher } from '../src/utils/cipher.js';

const uploads = mkdtempSync(join(tmpdir(), 'chat-uploads-'));
const config = readConfig({
  // Отдельная база: тесты очищают таблицы
  DATABASE_URL:
    process.env.TEST_DATABASE_URL ??
    'postgres://chat:chat@localhost:5432/chat_test',
  JWT_SECRET: 'test-secret',
  ENCRYPTION_KEY: 'ab'.repeat(32),
  UPLOADS_DIR: uploads,
});

interface Account {
  token: string;
  user: { id: string; username: string };
}

describe('Чат (e2e)', () => {
  let server: ChatServer;
  let url: string;
  let ann: Account;
  let bob: Account;
  let eve: Account;
  let conversationId: string;
  const sockets: Socket[] = [];

  /** Письма, которые ушли бы на почту: адрес и код */
  const letters = new Map<string, string>();
  const mail = {
    configured: true,
    check: () => {},
    send: async (to: string, { subject }: { subject: string }) => {
      letters.set(to, subject.slice(-6));
    },
  };
  const codeFor = (username: string) => letters.get(`${username}@test.dev`)!;

  /** Каждый раз новый человек со своим IP, если тест не просит иного */
  let people = 0;
  const newIp = () => `10.0.0.${++people}`;

  const apply = (username: string, changes: object = {}, ip = newIp()) =>
    request(url)
      .post('/api/auth/register')
      .set('X-Forwarded-For', ip)
      .send({
        username,
        email: `${username}@test.dev`,
        displayName: username,
        password: 'password1',
        ...changes,
      });

  const confirm = (id: string, code: string, ip = '10.1.0.1') =>
    request(url)
      .post('/api/auth/register/confirm')
      .set('X-Forwarded-For', ip)
      .send({ id, code });

  const register = async (username: string): Promise<Account> => {
    const { body } = await apply(username).expect(202);
    const response = await confirm(body.id, codeFor(username), newIp()).expect(
      201,
    );
    return response.body as Account;
  };

  const get = (path: string, account: Account) =>
    request(url)
      .get(`/api${path}`)
      .set('Authorization', `Bearer ${account.token}`);

  /** Скачивание от имени участника */
  const file = (link: string, account: Account) =>
    request(url).get(link).set('Authorization', `Bearer ${account.token}`);

  const connect = async (account: Account): Promise<Socket> => {
    const socket = io(url, { auth: { token: account.token }, forceNew: true });
    sockets.push(socket);
    await once(socket, 'connect');
    return socket;
  };

  const once = <T = any>(
    socket: Socket,
    event: string,
    matches: (payload: T) => boolean = () => true,
  ) =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Не пришло: ${event}`)),
        3000,
      );
      const listener = (payload: T) => {
        if (!matches(payload)) return;
        clearTimeout(timer);
        socket.off(event, listener);
        resolve(payload);
      };
      socket.on(event, listener);
    });

  const send = (
    socket: Socket,
    text: string,
    clientId: string = randomUUID(),
  ) =>
    socket
      .timeout(3000)
      .emitWithAck('message:send', { conversationId, clientId, text });

  beforeAll(async () => {
    server = await createChatServer(config, mail);
    const { http, db } = server;
    await new Promise<void>((done) => http.listen(0, '127.0.0.1', done));
    url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    await db.query(
      'TRUNCATE users, conversations, registrations, code_limits CASCADE',
    );

    ann = await register('ann');
    bob = await register('bob');
    eve = await register('eve');
    const response = await request(url)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${ann.token}`)
      .send({ userId: bob.user.id })
      .expect(200);
    conversationId = response.body.id;
  });

  afterEach(() => sockets.splice(0).forEach((socket) => socket.disconnect()));
  afterAll(async () => {
    // Даём серверу записать время выхода последних сокетов
    await new Promise((resolve) => setTimeout(resolve, 200));
    await server.close();
    rmSync(uploads, { recursive: true });
  });

  describe('вход', () => {
    it('не отдаёт хеш пароля и не пускает с неверным паролем', async () => {
      const login = (password: string) =>
        request(url)
          .post('/api/auth/login')
          .send({ username: 'ANN ', password });
      const ok = await login('password1').expect(200);
      expect(ok.body.user).not.toHaveProperty('passwordHash');
      await login('wrong').expect(401);
    });

    it('не даёт занять чужой логин и отклоняет короткий пароль', async () => {
      await apply('ann', { email: 'other@test.dev' }).expect(409);
      await apply('new_one', { password: 'short' }).expect(400);
    });

    it('проверяет email и не даёт занять чужой', async () => {
      await apply('new_one', { email: 'не почта' }).expect(400);
      await apply('new_one', { email: undefined }).expect(400);
      await apply('new_one', { email: 'ANN@test.dev ' }).expect(409);
    });

    it('создаёт аккаунт только после верного кода', async () => {
      const { body } = await apply('kate').expect(202);
      expect(body).toEqual({
        id: expect.any(String),
        email: 'kate@test.dev',
        mailed: true,
        retryAfter: 60,
      });
      const credentials = { username: 'kate', password: 'password1' };
      const login = () =>
        request(url).post('/api/auth/login').send(credentials);
      await login().expect(401);
      const code = codeFor('kate');
      const wrong = code === '000000' ? '000001' : '000000';
      await confirm(body.id, wrong).expect(400);

      const done = await confirm(body.id, code).expect(201);
      expect(done.body.user).not.toHaveProperty('email');
      await login().expect(200);
      // Второй раз тот же код не сработает
      await confirm(body.id, code).expect(400);
    });

    it('после пяти ошибок не принимает даже верный код', async () => {
      const { body } = await apply('leo').expect(202);
      const code = codeFor('leo');
      const wrong = code === '000000' ? '000001' : '000000';
      await Promise.all(
        Array.from({ length: 5 }, () => confirm(body.id, wrong).expect(400)),
      );
      await confirm(body.id, code).expect(400);
    });

    /** Как будто прошло столько минут */
    const skip = async (minutes: number) => {
      const { db } = server;
      const shift = `- make_interval(mins => ${minutes})`;
      await db.query(`UPDATE registrations SET sent_at = sent_at ${shift}`);
      await db.query(
        `UPDATE code_limits SET last_sent_at = last_sent_at ${shift},
           window_started_at = window_started_at ${shift},
           banned_until = banned_until ${shift}`,
      );
    };
    const resend = (id: string, ip = newIp()) =>
      request(url)
        .post('/api/auth/register/resend')
        .set('X-Forwarded-For', ip)
        .send({ id });

    it('новый код присылает не чаще раза в минуту, старый отменяет', async () => {
      const { body } = await apply('mia').expect(202);
      const old = codeFor('mia');
      await resend(body.id).expect(429);
      await apply('mia').expect(429);

      await skip(2);
      await resend(body.id).expect(202);
      const fresh = codeFor('mia');
      if (fresh !== old) await confirm(body.id, old).expect(400);

      await skip(11);
      await confirm(body.id, fresh).expect(400);
      await resend(randomUUID()).expect(400);
    });

    it('после трёх писем банит email на полчаса, с любого IP', async () => {
      const { body } = await apply('pat').expect(202);
      await skip(2);
      expect((await resend(body.id).expect(202)).body.retryAfter).toBe(60);
      await skip(2);
      expect((await resend(body.id).expect(202)).body.retryAfter).toBe(1800);
      await skip(28);
      await resend(body.id).expect(429);
      await apply('pat').expect(429);
      await skip(3);
      await resend(body.id).expect(202);
    });

    it('после трёх писем банит браузер, а соседей по IP нет', async () => {
      const ip = '203.0.113.5';
      const first = await apply('br_one', {}, ip).expect(202);
      const [cookie] = first.headers['set-cookie'];
      expect(cookie).toContain('HttpOnly');
      const again = (username: string, from = ip) =>
        apply(username, {}, from).set('Cookie', cookie.split(';')[0]);

      await again('br_two').expect(429);
      await skip(2);
      await again('br_two').expect(202);
      await skip(2);
      expect((await again('br_three').expect(202)).body.retryAfter).toBe(1800);
      await skip(2);
      // Смена IP не помогает, а сосед с тем же IP регистрируется сразу
      const banned = await again('br_four', newIp()).expect(429);
      expect(banned.body.message).toContain('полчаса');
      await apply('neighbour', {}, ip).expect(202);
      await skip(29);
      await again('br_four').expect(202);
    });

    it('без cookie останавливает IP после десяти писем', async () => {
      const ip = '203.0.113.6';
      // Все сразу: параллельные запросы не должны проскочить мимо счёта
      const answers = await Promise.all(
        Array.from({ length: 12 }, (_, i) => apply(`bot_${i}`, {}, ip)),
      );
      const sent = answers.filter(({ status }) => status === 202);
      expect(sent).toHaveLength(10);
      expect(answers.filter(({ status }) => status === 429)).toHaveLength(2);
      // Входить в готовый аккаунт бан не мешает
      await request(url)
        .post('/api/auth/login')
        .set('X-Forwarded-For', ip)
        .send({ username: 'ann', password: 'password1' })
        .expect(200);
      await skip(31);
      await apply('bot_again', {}, ip).expect(202);
    });

    it('редкие регистрации с одного IP до бана не копятся', async () => {
      const ip = '203.0.113.7';
      for (let i = 0; i < 12; i++) {
        await apply(`office_${i}`, {}, ip).expect(202);
        await skip(10);
      }
    });

    it('чужая анкета с той же почтой не подменит мою', async () => {
      const mine = await apply('nina').expect(202);
      const myCode = codeFor('nina');
      await skip(2);
      const other = await apply('nick', {
        email: 'nina@test.dev',
        password: 'attacker1',
      }).expect(202);
      expect(other.body.id).not.toBe(mine.body.id);
      const { body } = await confirm(mine.body.id, myCode).expect(201);
      expect(body.user.username).toBe('nina');
      await confirm(other.body.id, codeFor('nina')).expect(400);
    });

    it('если письмо не ушло, даёт сразу попробовать снова', async () => {
      const { send } = mail;
      mail.send = () => Promise.reject(unavailable('Письмо не ушло'));
      await apply('olga').expect(503);
      mail.send = send;
      await apply('olga').expect(202);
    });

    it('закрывает API и сокет без токена', async () => {
      await request(url).get('/api/conversations').expect(401);
      const socket = io(url, { auth: { token: 'bad' }, forceNew: true });
      sockets.push(socket);
      const error = await once<Error>(socket, 'connect_error');
      expect(error.message).toBe('unauthorized');
    });
  });

  describe('диалоги', () => {
    it('открывает один и тот же диалог с обеих сторон, даже одновременно', async () => {
      const open = (from: Account, to: Account) =>
        request(url)
          .post('/api/conversations')
          .set('Authorization', `Bearer ${from.token}`)
          .send({ userId: to.user.id })
          .expect(200);
      const [first, second] = await Promise.all([
        open(eve, bob),
        open(bob, eve),
      ]);
      expect(first.body.id).toBe(second.body.id);
    });

    it('не пускает постороннего ни читать, ни писать', async () => {
      await get(`/conversations/${conversationId}/messages`, eve).expect(404);
      const socket = await connect(eve);
      expect(await send(socket, 'привет')).toEqual({
        ok: false,
        error: 'Диалог не найден',
      });
    });
  });

  describe('сообщения', () => {
    it('доставляет сообщение на все устройства обоих участников', async () => {
      const [annWeb, annPhone, bobPhone] = [
        await connect(ann),
        await connect(ann),
        await connect(bob),
      ];
      const received = [annPhone, bobPhone].map((s) => once(s, 'message:new'));
      const reply = await send(annWeb, '  Привет, Боб!  ');
      expect(reply).toMatchObject({
        ok: true,
        message: { text: 'Привет, Боб!' },
      });
      for (const message of await Promise.all(received)) {
        expect(message).toEqual(reply.message);
      }
    });

    it('не создаёт дубль при повторной отправке', async () => {
      const socket = await connect(ann);
      const clientId = randomUUID();
      const [first, second] = await Promise.all([
        send(socket, 'один раз', clientId),
        send(socket, 'один раз', clientId),
      ]);
      expect(second.message.id).toBe(first.message.id);
      const { body } = await get(
        `/conversations/${conversationId}/messages`,
        ann,
      );
      expect(
        body.messages.filter(
          (m: { clientId: string }) => m.clientId === clientId,
        ),
      ).toHaveLength(1);
    });

    it('объясняет в ответе, почему пустое сообщение не принято', async () => {
      const socket = await connect(ann);
      const reply = await send(socket, '   ');
      expect(reply.ok).toBe(false);
      expect(reply.error).toContain('от 1 до 4000');
    });

    it('листает историю назад без пропусков и повторов', async () => {
      const socket = await connect(bob);
      for (let i = 0; i < 7; i++) await send(socket, `строка ${i}`);
      const page = async (before?: number) => {
        const query = before ? `&before=${before}` : '';
        const path = `/conversations/${conversationId}/messages?limit=4${query}`;
        return (await get(path, ann).expect(200)).body as {
          messages: { id: number }[];
          hasMore: boolean;
        };
      };
      const ids: number[] = [];
      let current = await page();
      ids.unshift(...current.messages.map((m) => m.id));
      while (current.hasMore) {
        current = await page(ids[0]);
        ids.unshift(...current.messages.map((m) => m.id));
      }
      const all = (await get(`/conversations/${conversationId}/messages`, ann))
        .body;
      expect(ids).toEqual(all.messages.map((m: { id: number }) => m.id));
    });
  });

  it('считает непрочитанные и сообщает собеседнику о прочтении', async () => {
    const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
    const summary = async () =>
      (await get(`/conversations/${conversationId}`, bob)).body as {
        unreadCount: number;
      };
    const { message } = await send(annSocket, 'прочитай меня');
    expect((await summary()).unreadCount).toBeGreaterThan(0);

    const receipt = once(annSocket, 'message:read');
    // Завышенный id не должен отметить прочитанными будущие сообщения
    await bobSocket.emitWithAck('message:read', {
      conversationId,
      messageId: message.id + 1000,
    });
    expect(await receipt).toEqual({
      conversationId,
      userId: bob.user.id,
      messageId: message.id,
    });
    expect((await summary()).unreadCount).toBe(0);
  });

  it('показывает набор текста только собеседнику', async () => {
    const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
    const echoed = vi.fn();
    annSocket.on('typing', echoed);
    const event = once(bobSocket, 'typing');
    annSocket.emit('typing', { conversationId, typing: true });
    expect(await event).toEqual({
      conversationId,
      userId: ann.user.id,
      typing: true,
    });
    expect(echoed).not.toHaveBeenCalled();
  });

  it('держит человека в сети, пока не закроется последнее устройство', async () => {
    const watcher = await connect(bob);
    const isAnn = (event: { userId: string }) => event.userId === ann.user.id;
    // Выход Энн из прошлого теста может прийти с опозданием, ждём именно вход
    const cameOnline = once<{ userId: string; online: boolean }>(
      watcher,
      'presence',
      (event) => isAnn(event) && event.online,
    );
    const web = await connect(ann);
    expect(await cameOnline).toMatchObject({ online: true });
    const phone = await connect(ann);

    const offline = vi.fn();
    watcher.on('presence', (event) => isAnn(event) && offline(event));
    web.disconnect();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(offline).not.toHaveBeenCalled();

    const left = once(watcher, 'presence', isAnn);
    phone.disconnect();
    expect(await left).toMatchObject({
      online: false,
      lastSeenAt: expect.any(String),
    });
  });

  describe('профиль', () => {
    const png = Buffer.from('\x89PNG\r\n\x1a\nкартинка', 'latin1');
    const upload = (account: Account, data: Buffer, type = 'image/png') =>
      request(url)
        .put('/api/users/me/avatar')
        .set('Authorization', `Bearer ${account.token}`)
        .set('Content-Type', type)
        .send(data);

    it('сохраняет фото, показывает его собеседнику и удаляет', async () => {
      const watcher = await connect(bob);
      const event = once(watcher, 'user:updated');
      const { body } = await upload(ann, png).expect(200);
      expect(await event).toMatchObject({
        id: ann.user.id,
        avatarUrl: body.avatarUrl,
      });

      // Картинку браузер запрашивает без токена
      const image = await request(url).get(body.avatarUrl).expect(200);
      expect(image.headers['content-type']).toBe('image/png');
      expect(image.body).toEqual(png);

      const path = `/conversations/${conversationId}`;
      expect((await get(path, bob)).body.peer.avatarUrl).toBe(body.avatarUrl);

      const second = await upload(ann, png).expect(200);
      expect(second.body.avatarUrl).not.toBe(body.avatarUrl);
      await request(url).get(body.avatarUrl).expect(404);

      const removed = await request(url)
        .delete('/api/users/me/avatar')
        .set('Authorization', `Bearer ${ann.token}`)
        .expect(200);
      expect(removed.body.avatarUrl).toBeNull();
      await request(url).get(second.body.avatarUrl).expect(404);
    });

    it('не принимает файл, который только выдаёт себя за картинку', async () => {
      await upload(ann, Buffer.from('<script>1</script>')).expect(400);
      await upload(ann, png, 'text/html').expect(400);
      await upload(ann, Buffer.concat([png, Buffer.alloc(600_000)])).expect(
        413,
      );
    });

    it('меняет имя и не принимает пустое', async () => {
      const rename = (displayName: string) =>
        request(url)
          .patch('/api/users/me')
          .set('Authorization', `Bearer ${eve.token}`)
          .send({ displayName });
      expect((await rename('  Ева ').expect(200)).body.displayName).toBe('Ева');
      await rename('   ').expect(400);
    });
  });

  describe('папки', () => {
    const call = (
      method: 'post' | 'put' | 'delete',
      path: string,
      account: Account,
      body?: object,
    ) =>
      request(url)
        [method](`/api/folders${path}`)
        .set('Authorization', `Bearer ${account.token}`)
        .send(body);

    it('создаёт, меняет и удаляет папку на всех устройствах', async () => {
      const phone = await connect(ann);
      const event = once(phone, 'folders');
      const { body: folder } = await call('post', '', ann, {
        name: ' Работа ',
        conversationIds: [conversationId, randomUUID()],
      }).expect(201);
      // Чужие и несуществующие диалоги в папку не попадают
      expect(folder).toMatchObject({
        name: 'Работа',
        conversationIds: [conversationId],
      });
      expect(await event).toEqual([folder]);

      await call('put', `/${folder.id}`, ann, {
        name: 'Дом',
        conversationIds: [],
      }).expect(200);
      expect((await get('/folders', ann)).body).toEqual([
        { id: folder.id, name: 'Дом', conversationIds: [] },
      ]);

      await call('delete', `/${folder.id}`, ann).expect(204);
      expect((await get('/folders', ann)).body).toEqual([]);
    });

    it('не даёт трогать чужие папки и класть в свои чужие диалоги', async () => {
      const { body: folder } = await call('post', '', ann, {
        name: 'Моя',
        conversationIds: [conversationId],
      });
      const change = { name: 'x', conversationIds: [] };
      await call('put', `/${folder.id}`, eve, change).expect(404);
      await call('delete', `/${folder.id}`, eve).expect(404);
      expect((await get('/folders', eve)).body).toEqual([]);

      const { body: foreign } = await call('post', '', eve, {
        name: 'Чужое',
        conversationIds: [conversationId],
      });
      expect(foreign.conversationIds).toEqual([]);
    });
  });

  describe('вложения', () => {
    const bytes = Buffer.from('0123456789');
    const photo = {
      kind: 'image',
      name: 'Кот (1).png',
      type: 'image/png',
      width: 40,
      height: 30,
    };
    const upload = (account: Account, info: object, data = bytes) =>
      request(url)
        .post('/api/attachments')
        .set('Authorization', `Bearer ${account.token}`)
        .set('Content-Type', 'application/octet-stream')
        .set('X-Attachment', encodeURIComponent(JSON.stringify(info)))
        .send(data);
    const attach = (socket: Socket, attachmentId: string, text = '') =>
      socket.timeout(3000).emitWithAck('message:send', {
        conversationId,
        clientId: randomUUID(),
        text,
        attachmentId,
      });

    it('доставляет фото без подписи и показывает его в истории', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const { body } = await upload(ann, photo).expect(201);
      const event = once(bobSocket, 'message:new');
      const reply = await attach(annSocket, body.id);
      expect(reply.ok).toBe(true);
      expect(await event).toEqual(reply.message);
      expect(reply.message).toMatchObject({
        text: '',
        attachment: { ...photo, size: bytes.length },
      });

      const path = `/conversations/${conversationId}`;
      const history = await get(`${path}/messages`, bob);
      expect(history.body.messages.at(-1)).toEqual(reply.message);
      expect((await get(path, bob)).body.lastMessage).toEqual(reply.message);

      const { url: link } = reply.message.attachment;
      const image = await file(link, bob).expect(200);
      expect(image.headers['content-type']).toBe('image/png');
      expect(image.headers['content-disposition']).toBeUndefined();
      expect(image.body).toEqual(bytes);

      const part = await file(link, bob).set('Range', 'bytes=2-4');
      expect(part.status).toBe(206);
      expect(part.body.toString()).toBe('234');

      const saved = await file(`${link}?download`, bob).expect(200);
      expect(saved.headers['content-disposition']).toBe(
        `attachment; filename*=UTF-8''%D0%9A%D0%BE%D1%82%20%281%29.png`,
      );
    });

    it('отдаёт видео кружка по отдельности', async () => {
      const parts = [
        { size: 4, duration: 1 },
        { size: 6, duration: 2.5 },
      ];
      const circle = { kind: 'circle', name: 'Кружок.mp4', type: 'video/mp4' };
      await upload(ann, { ...circle, parts: [parts[0], parts[0]] }).expect(400);

      const { body } = await upload(ann, { ...circle, parts }).expect(201);
      const { message } = await attach(await connect(ann), body.id);
      expect(message.attachment).toMatchObject({ parts, size: 10 });

      const link = message.attachment.url;
      const second = await file(`${link}?part=1`, bob).expect(200);
      expect(second.body.toString()).toBe('456789');
      expect(second.headers['content-length']).toBe('6');
      const range = await file(`${link}?part=1`, bob)
        .set('Range', 'bytes=1-2')
        .expect(206);
      expect(range.body.toString()).toBe('56');
      expect(range.headers['content-range']).toBe('bytes 1-2/6');
      const first = await file(`${link}?part=0`, bob).expect(200);
      expect(first.body.toString()).toBe('0123');
      expect(first.headers.etag).not.toBe(second.headers.etag);
      await file(`${link}?part=2`, bob).expect(404);
    });

    it('опасный тип отдаёт только на скачивание', async () => {
      const page = { kind: 'image', name: 'x.html', type: 'text/html' };
      const { body } = await upload(ann, page).expect(201);
      const saved = await file(`/api/attachments/${body.id}`, ann).expect(200);
      expect(saved.headers['content-type']).toBe('application/octet-stream');
      expect(saved.headers['content-disposition']).toContain('attachment');
      expect(saved.headers['x-content-type-options']).toBe('nosniff');
    });

    it('отдаёт файл только тем, кто видит сообщение с ним', async () => {
      const { body } = await upload(ann, photo).expect(201);
      const link = `/api/attachments/${body.id}`;
      await request(url).get(link).expect(401);
      await file(link, ann).expect(200);
      await file(link, bob).expect(404);

      const annSocket = await connect(ann);
      const { message } = await attach(annSocket, body.id);
      await file(link, bob).expect(200);
      await file(link, eve).expect(404);

      // Теги <img> и <video>: токен приходит в cookie, которую ставит вход
      const signIn = await request(url)
        .post('/api/auth/login')
        .send({ username: 'bob', password: 'password1' })
        .expect(200);
      const cookie = String(signIn.headers['set-cookie']);
      expect(cookie).toMatch(/chat_files=.*HttpOnly/);
      expect(cookie).toContain('Path=/api/attachments');
      const pair = cookie.split(';')[0];
      await request(url).get(link).set('Cookie', pair).expect(200);
      // Больше эта cookie ничего не открывает
      await request(url).get('/api/auth/me').set('Cookie', pair).expect(401);

      const bobSocket = await connect(bob);
      await bobSocket.timeout(3000).emitWithAck('message:delete', {
        messageId: message.id,
        forEveryone: false,
      });
      await file(link, bob).expect(404);
    });

    it('перематывает большой файл и отвечает на условные запросы', async () => {
      const data = Buffer.from(
        Array.from({ length: 200_000 }, (_, i) => (i * 7 + (i >> 8)) & 255),
      );
      const { body } = await upload(ann, photo, data).expect(201);
      const link = `/api/attachments/${body.id}`;
      const whole = await file(link, ann).expect(200);
      expect(whole.headers['accept-ranges']).toBe('bytes');
      expect(whole.headers['content-length']).toBe('200000');
      expect(data.equals(whole.body)).toBe(true);
      for (const [range, start, end] of [
        ['bytes=65000-66000', 65_000, 66_001],
        ['bytes=131072-', 131_072, 200_000],
        ['bytes=-10', 199_990, 200_000],
        ['bytes=199999-300000', 199_999, 200_000],
      ] as const) {
        const part = await file(link, ann).set('Range', range).expect(206);
        expect(part.headers['content-range']).toBe(
          `bytes ${start}-${end - 1}/200000`,
        );
        expect(data.subarray(start, end).equals(part.body)).toBe(true);
      }
      await file(link, ann).set('Range', 'bytes=200000-').expect(416);
      const { etag } = whole.headers;
      await file(link, ann).set('If-None-Match', etag).expect(304);
      const head = await request(url)
        .head(link)
        .set('Authorization', `Bearer ${ann.token}`)
        .expect(200);
      expect(head.headers['content-length']).toBe('200000');
    });

    it('не даёт прикрепить чужой файл и отправить пустое сообщение', async () => {
      const { body } = await upload(ann, photo);
      const bobSocket = await connect(bob);
      expect((await attach(bobSocket, body.id)).ok).toBe(false);
      expect((await send(bobSocket, '')).ok).toBe(false);
    });

    it('не принимает файл без входа, описания, пустой и слишком большой', async () => {
      const before = readdirSync(uploads).length;
      await request(url).post('/api/attachments').send('x').expect(401);
      await upload(ann, { kind: 'image' }).expect(400);
      await upload(ann, photo, Buffer.alloc(0)).expect(400);
      // Большой файл сервер отклоняет по одному заголовку, не дожидаясь тела
      const status = await new Promise((resolve, reject) => {
        const huge = httpRequest(`${url}/api/attachments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${ann.token}`,
            'Content-Type': 'application/octet-stream',
            'Content-Length': 50 * 1024 * 1024 + 1,
          },
        });
        huge.on('error', reject);
        huge.on('response', (response) => {
          resolve(response.statusCode);
          huge.destroy();
        });
        huge.flushHeaders();
      });
      expect(status).toBe(413);
      expect(readdirSync(uploads)).toHaveLength(before);
    });
  });

  describe('выход', () => {
    it('токен больше не работает, а сокет закрывается', async () => {
      const login = async (): Promise<Account> =>
        (
          await request(url)
            .post('/api/auth/login')
            .send({ username: 'eve', password: 'password1' })
            .expect(200)
        ).body;
      const [phone, web] = [await login(), await login()];
      const [phoneSocket, webSocket] = [
        await connect(phone),
        await connect(web),
      ];
      const closed = once<string>(phoneSocket, 'disconnect');
      await request(url)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${phone.token}`)
        .expect(204);
      expect(await closed).toBe('io server disconnect');
      await get('/auth/me', phone).expect(401);

      const refused = io(url, { auth: { token: phone.token }, forceNew: true });
      sockets.push(refused);
      const error = await once<Error>(refused, 'connect_error');
      expect(error.message).toBe('unauthorized');

      // Другие входы того же человека остаются
      await get('/auth/me', web).expect(200);
      expect(webSocket.connected).toBe(true);
    });
  });

  describe('шифрование', () => {
    const secret = 'Секретный текст 42';
    const other = 'cd'.repeat(32);
    const upload = async (data: string) =>
      (
        await request(url)
          .post('/api/attachments')
          .set('Authorization', `Bearer ${ann.token}`)
          .set('Content-Type', 'application/octet-stream')
          .set(
            'X-Attachment',
            encodeURIComponent(
              JSON.stringify({ kind: 'file', name: 'тайна.txt', type: '' }),
            ),
          )
          .send(Buffer.from(data))
          .expect(201)
      ).body.id as string;
    const post = async (attachmentId: string) => {
      const socket = await connect(ann);
      const { message } = await socket
        .timeout(3000)
        .emitWithAck('message:send', {
          conversationId,
          clientId: randomUUID(),
          text: secret,
          attachmentId,
        });
      return message as { id: number; attachment: { url: string } };
    };
    const stored = async (id: number) => {
      const [[row]] = await server.db.query(
        `SELECT text, attachment, a.view FROM messages
         JOIN attachments a ON a.view->>'url' = attachment->>'url'
         WHERE messages.id = ${id}`,
      );
      return row as { text: string; attachment: object; view: object };
    };

    it('в базе и на диске нет ни текста, ни имени, ни содержимого', async () => {
      const id = await upload(secret);
      const message = await post(id);
      const row = JSON.stringify(await stored(message.id));
      expect(row).toContain('enc1:');
      expect(row).not.toContain('Секретный');
      expect(row).not.toContain('тайна');
      const bytes = readFileSync(join(uploads, id));
      expect(bytes.includes(Buffer.from('Секретный'))).toBe(false);
    });

    it('шифрует старые данные при запуске и ничего не теряет', async () => {
      const id = await upload(secret);
      const message = await post(id);
      const path = `/conversations/${conversationId}/messages?limit=1`;
      const before = (await get(path, bob).expect(200)).body;
      const { db } = server;

      // Возвращаем всё к виду, в каком оно хранилось до шифрования
      const view = JSON.stringify(before.messages[0].attachment);
      const bind = { bind: [secret, view, message.id] };
      await db.query(
        'UPDATE messages SET text = $1, attachment = $2::jsonb WHERE id = $3',
        bind,
      );
      await db.query('UPDATE attachments SET view = $1::jsonb WHERE id = $2', {
        bind: [view, id],
      });
      writeFileSync(join(uploads, id), secret);

      // Второй раз делать уже нечего
      const cipher = new Cipher(config.encryptionKey);
      await encryptExisting(db, uploads, cipher);
      await encryptExisting(db, uploads, cipher);
      const row = JSON.stringify(await stored(message.id));
      expect(row).not.toContain('Секретный');
      expect(row).not.toContain('тайна');
      const bytes = readFileSync(join(uploads, id));
      expect(bytes.includes(Buffer.from('Секретный'))).toBe(false);
      expect(existsSync(join(uploads, `${id}.tmp`))).toBe(false);
      expect((await get(path, bob).expect(200)).body).toEqual(before);
      const saved = await file(message.attachment.url, bob).buffer(true);
      expect(saved.body.toString()).toBe(secret);
    });

    it('чужой ключ замечает при запуске', async () => {
      await expect(
        encryptExisting(server.db, uploads, new Cipher(other)),
      ).rejects.toThrow('ENCRYPTION_KEY');
    });
  });

  describe('избранное', () => {
    const openSaved = async (account: Account) =>
      (
        await request(url)
          .post('/api/conversations')
          .set('Authorization', `Bearer ${account.token}`)
          .send({ userId: account.user.id })
          .expect(200)
      ).body;

    it('это диалог с собой, один на человека и закрытый для других', async () => {
      const saved = await openSaved(ann);
      expect(saved).toMatchObject({
        saved: true,
        unreadCount: 0,
        peer: { id: ann.user.id, displayName: 'Избранное' },
      });
      expect((await openSaved(ann)).id).toBe(saved.id);
      await get(`/conversations/${saved.id}`, bob).expect(404);

      const [phone, web] = [await connect(ann), await connect(ann)];
      const event = once(web, 'message:new');
      await phone.timeout(3000).emitWithAck('message:send', {
        conversationId: saved.id,
        clientId: randomUUID(),
        text: 'купить хлеб',
      });
      expect(await event).toMatchObject({ text: 'купить хлеб' });
      const list = (await get('/conversations', ann)).body;
      expect(list[0]).toMatchObject({ id: saved.id, unreadCount: 0 });
    });

    it('не рассылает набор текста в избранном посторонним', async () => {
      const saved = await openSaved(ann);
      const [annSocket, eveSocket] = [await connect(ann), await connect(eve)];
      let leaked = false;
      eveSocket.on('typing', () => (leaked = true));
      annSocket.emit('typing', { conversationId: saved.id, typing: true });
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(leaked).toBe(false);
    });

    it('сохраняет копию чужого сообщения с именем автора и без дублей', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const { message } = await send(bobSocket, 'важное');
      const save = (socket: Socket, clientId: string) =>
        socket
          .timeout(3000)
          .emitWithAck('message:forward', { messageId: message.id, clientId });

      const clientId = randomUUID();
      const first = await save(annSocket, clientId);
      expect(first.message).toMatchObject({
        conversationId: (await openSaved(ann)).id,
        senderId: ann.user.id,
        text: 'важное',
        forwardedFrom: 'bob',
      });
      expect((await save(annSocket, clientId)).message.id).toBe(
        first.message.id,
      );

      const eveSocket = await connect(eve);
      expect((await save(eveSocket, randomUUID())).ok).toBe(false);
    });
  });

  describe('пересылка и удаление', () => {
    const forward = (socket: Socket, messageId: number, target: string) =>
      socket.timeout(3000).emitWithAck('message:forward', {
        messageId,
        conversationId: target,
        clientId: randomUUID(),
      });
    const remove = (socket: Socket, messageId: number, forEveryone: boolean) =>
      socket
        .timeout(3000)
        .emitWithAck('message:delete', { messageId, forEveryone });
    const openWith = async (account: Account, peer: Account) =>
      (
        await request(url)
          .post('/api/conversations')
          .set('Authorization', `Bearer ${account.token}`)
          .send({ userId: peer.user.id })
          .expect(200)
      ).body.id as string;
    const historyIds = async (account: Account) =>
      (
        await get(`/conversations/${conversationId}/messages`, account).expect(
          200,
        )
      ).body.messages.map((m: { id: number }) => m.id) as number[];

    it('пересылает в другой диалог и не пускает в чужой', async () => {
      const [annSocket, bobSocket, eveSocket] = [
        await connect(ann),
        await connect(bob),
        await connect(eve),
      ];
      const { message } = await send(bobSocket, 'перешли это');
      const withEve = await openWith(ann, eve);
      const event = once(eveSocket, 'message:new');
      const first = await forward(annSocket, message.id, withEve);
      expect(await event).toMatchObject({
        conversationId: withEve,
        senderId: ann.user.id,
        text: 'перешли это',
        forwardedFrom: 'bob',
      });

      // Имя первого автора остаётся и при повторной пересылке
      const bobEve = await openWith(eve, bob);
      const second = await forward(eveSocket, first.message.id, bobEve);
      expect(second.message.forwardedFrom).toBe('bob');

      expect((await forward(bobSocket, message.id, withEve)).ok).toBe(false);
      expect((await forward(eveSocket, message.id, bobEve)).ok).toBe(false);
    });

    it('у себя: пропадает только у того, кто удалил', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      let leaked = false;
      annSocket.on('message:deleted', () => (leaked = true));
      const { message } = await send(annSocket, 'только у боба исчезнет');
      const path = `/conversations/${conversationId}`;
      const unread = (await get(path, bob)).body.unreadCount;

      const event = once(bobSocket, 'message:deleted');
      expect((await remove(bobSocket, message.id, false)).ok).toBe(true);
      expect(await event).toEqual({ conversationId, messageId: message.id });

      expect(await historyIds(bob)).not.toContain(message.id);
      expect(await historyIds(ann)).toContain(message.id);
      const bobView = (await get(path, bob)).body;
      expect(bobView.lastMessage.id).not.toBe(message.id);
      expect(bobView.unreadCount).toBe(unread - 1);
      expect((await get(path, ann)).body.lastMessage.id).toBe(message.id);
      expect(leaked).toBe(false);
      // Скрытое нельзя ни переслать, ни удалить ещё раз
      expect((await forward(bobSocket, message.id, conversationId)).ok).toBe(
        false,
      );
      expect((await remove(bobSocket, message.id, true)).ok).toBe(false);
    });

    it('у обоих: пропадает у всех, посторонний удалить не может', async () => {
      const [annSocket, bobSocket, eveSocket] = [
        await connect(ann),
        await connect(bob),
        await connect(eve),
      ];
      const { message } = await send(annSocket, 'исчезнет у всех');
      expect((await remove(eveSocket, message.id, true)).ok).toBe(false);

      const event = once(annSocket, 'message:deleted');
      expect((await remove(bobSocket, message.id, true)).ok).toBe(true);
      expect(await event).toEqual({ conversationId, messageId: message.id });
      expect(await historyIds(ann)).not.toContain(message.id);
      expect(await historyIds(bob)).not.toContain(message.id);
    });

    it('стирает файл вместе с последним сообщением, где он есть', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const uploaded = await request(url)
        .post('/api/attachments')
        .set('Authorization', `Bearer ${ann.token}`)
        .set('Content-Type', 'application/octet-stream')
        .set(
          'X-Attachment',
          encodeURIComponent(
            JSON.stringify({ kind: 'file', name: 'a.txt', type: 'text/plain' }),
          ),
        )
        .send(Buffer.from('hello'))
        .expect(201);
      const { message } = await annSocket
        .timeout(3000)
        .emitWithAck('message:send', {
          conversationId,
          clientId: randomUUID(),
          text: '',
          attachmentId: uploaded.body.id,
        });
      const copy = await forward(annSocket, message.id, conversationId);
      const path = message.attachment.url as string;

      await remove(annSocket, message.id, true);
      await file(path, bob).expect(200);

      // Каждый удалил только у себя: копия больше никому не нужна
      await remove(annSocket, copy.message.id, false);
      await file(path, bob).expect(200);
      await remove(bobSocket, copy.message.id, false);
      await file(path, ann).expect(404);
      expect(readdirSync(uploads)).not.toContain(uploaded.body.id);
    });
  });

  describe('удаление переписки и вложения для профиля', () => {
    const clear = (socket: Socket, id: string, forEveryone: boolean) =>
      socket.timeout(3000).emitWithAck('conversation:delete', {
        conversationId: id,
        forEveryone,
      });
    const post = (socket: Socket, id: string, body: object) =>
      socket.timeout(3000).emitWithAck('message:send', {
        conversationId: id,
        clientId: randomUUID(),
        text: '',
        ...body,
      });
    const upload = async (account: Account, kind: string, type: string) =>
      (
        await request(url)
          .post('/api/attachments')
          .set('Authorization', `Bearer ${account.token}`)
          .set('Content-Type', 'application/octet-stream')
          .set(
            'X-Attachment',
            encodeURIComponent(JSON.stringify({ kind, name: 'a', type })),
          )
          .send(Buffer.from(kind))
          .expect(201)
      ).body.id as string;
    const listed = async (account: Account) =>
      (await get('/conversations', account).expect(200)).body.map(
        (c: { id: string }) => c.id,
      ) as string[];
    const texts = async (account: Account, id: string) =>
      (
        await get(`/conversations/${id}/messages`, account).expect(200)
      ).body.messages.map((m: { text: string }) => m.text) as string[];

    /** Новая пара людей с перепиской */
    const pair = async (first: string, second: string) => {
      const [one, two] = [await register(first), await register(second)];
      const { body } = await request(url)
        .post('/api/conversations')
        .set('Authorization', `Bearer ${one.token}`)
        .send({ userId: two.user.id })
        .expect(200);
      const id = body.id as string;
      const sockets = [await connect(one), await connect(two)] as const;
      await post(sockets[0], id, { text: 'первое' });
      await post(sockets[1], id, { text: 'второе' });
      return { one, two, id, sockets };
    };

    it('у себя: собеседник ничего не замечает, новое письмо возвращает диалог', async () => {
      const { one, two, id, sockets } = await pair('del_a', 'del_b');
      let leaked = false;
      sockets[1].on('conversation:deleted', () => (leaked = true));
      const event = once(sockets[0], 'conversation:deleted');
      expect((await clear(sockets[0], id, false)).ok).toBe(true);
      expect(await event).toEqual({ conversationId: id });

      expect(await listed(one)).not.toContain(id);
      expect(await texts(one, id)).toEqual([]);
      expect(await texts(two, id)).toEqual(['первое', 'второе']);
      expect(leaked).toBe(false);

      await post(sockets[1], id, { text: 'третье' });
      expect(await listed(one)).toContain(id);
      expect(await texts(one, id)).toEqual(['третье']);
    });

    it('у обоих: переписка исчезает вместе с файлами, посторонний не может', async () => {
      const { one, two, id, sockets } = await pair('del_c', 'del_d');
      const attachmentId = await upload(one, 'file', 'text/plain');
      await post(sockets[0], id, { attachmentId });
      const eveSocket = await connect(eve);
      expect((await clear(eveSocket, id, true)).ok).toBe(false);

      const event = once(sockets[1], 'conversation:deleted');
      expect((await clear(sockets[0], id, true)).ok).toBe(true);
      expect(await event).toEqual({ conversationId: id });
      for (const account of [one, two]) {
        expect(await listed(account)).not.toContain(id);
        expect(await texts(account, id)).toEqual([]);
      }
      expect(readdirSync(uploads)).not.toContain(attachmentId);
    });

    it('когда удалили оба по отдельности, стирает и файлы', async () => {
      const { one, id, sockets } = await pair('del_e', 'del_f');
      const attachmentId = await upload(one, 'file', 'text/plain');
      await post(sockets[0], id, { attachmentId });
      await clear(sockets[0], id, false);
      expect(readdirSync(uploads)).toContain(attachmentId);
      await clear(sockets[1], id, false);
      expect(readdirSync(uploads)).not.toContain(attachmentId);
      const [rows] = await server.db.query(
        `SELECT 1 FROM messages WHERE conversation_id = '${id}'`,
      );
      expect(rows).toEqual([]);
    });

    it('отдаёт вложения по видам, постранично и только участникам', async () => {
      const { one, two, id, sockets } = await pair('med_a', 'med_b');
      const sent: number[] = [];
      for (const [kind, type] of [
        ['image', 'image/png'],
        ['video', 'video/mp4'],
        ['file', 'text/plain'],
        ['voice', 'audio/mp4'],
        ['circle', 'video/mp4'],
      ]) {
        const attachmentId = await upload(one, kind, type);
        const { message } = await post(sockets[0], id, { attachmentId });
        sent.push(message.id);
      }
      const [image, video, file, voice, circle] = sent;
      const page = async (query: string) => {
        const path = `/conversations/${id}/messages?attachments=${query}`;
        const { body } = await get(path, two).expect(200);
        return [body.messages.map((m: { id: number }) => m.id), body.hasMore];
      };
      expect(await page('media')).toEqual([[image, video], false]);
      expect(await page('media&limit=1')).toEqual([[video], true]);
      expect(await page(`media&limit=1&before=${video}`)).toEqual([
        [image],
        false,
      ]);
      expect(await page('files')).toEqual([[file], false]);
      expect(await page('voice')).toEqual([[voice, circle], false]);
      const path = `/conversations/${id}/messages?attachments=`;
      await get(`${path}media`, eve).expect(404);
      await get(`${path}other`, one).expect(400);
    });
  });

  describe('ответы', () => {
    const reply = (
      socket: Socket,
      replyToId: number,
      text: string,
      target = conversationId,
    ) =>
      socket.timeout(3000).emitWithAck('message:send', {
        conversationId: target,
        clientId: randomUUID(),
        text,
        replyToId,
      });
    const remove = (socket: Socket, messageId: number, forEveryone: boolean) =>
      socket
        .timeout(3000)
        .emitWithAck('message:delete', { messageId, forEveryone });
    const quoteFor = async (account: Account, id: number) => {
      const path = `/conversations/${conversationId}/messages`;
      const { messages } = (await get(path, account).expect(200)).body;
      return messages.find((m: { id: number }) => m.id === id).replyTo;
    };

    it('показывает обоим, на что ответили', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const { message } = await send(annSocket, 'во сколько встреча?');
      const quote = {
        id: message.id,
        senderId: ann.user.id,
        senderName: 'ann',
        text: 'во сколько встреча?',
        attachment: null,
      };
      const event = once(annSocket, 'message:new');
      const answer = await reply(bobSocket, message.id, 'в семь');
      expect(answer.message.replyTo).toEqual(quote);
      expect(await event).toMatchObject({ text: 'в семь', replyTo: quote });
      expect(await quoteFor(ann, answer.message.id)).toEqual(quote);
      const view = (await get(`/conversations/${conversationId}`, ann)).body;
      expect(view.lastMessage.replyTo).toEqual(quote);
    });

    it('не цитирует сообщение из другого диалога', async () => {
      const [annSocket, eveSocket] = [await connect(ann), await connect(eve)];
      const { message } = await send(annSocket, 'секрет от евы');
      const withEve = await request(url)
        .post('/api/conversations')
        .set('Authorization', `Bearer ${eve.token}`)
        .send({ userId: ann.user.id })
        .expect(200);
      const answer = await reply(
        eveSocket,
        message.id,
        'что там?',
        withEve.body.id,
      );
      expect(answer.ok).toBe(true);
      expect(answer.message.replyTo).toBeNull();
    });

    it('после удаления исходного цитаты больше нет, а ответ остаётся', async () => {
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const { message } = await send(annSocket, 'удалят');
      const { id } = (await reply(bobSocket, message.id, 'ответ')).message;

      await remove(bobSocket, message.id, false);
      expect(await quoteFor(bob, id)).toBeNull();
      expect(await quoteFor(ann, id)).not.toBeNull();

      await remove(annSocket, message.id, true);
      expect(await quoteFor(ann, id)).toBeNull();
      const late = await reply(bobSocket, message.id, 'поздно');
      expect(late.message).toMatchObject({ text: 'поздно', replyTo: null });
    });
  });

  describe('группы', () => {
    type Method = 'post' | 'patch' | 'put' | 'delete';
    const call = (
      method: Method,
      path: string,
      account: Account,
      body?: object,
    ) =>
      request(url)
        [method](`/api/groups${path}`)
        .set('Authorization', `Bearer ${account.token}`)
        .send(body);
    const create = async (owner: Account, name: string, ...people: Account[]) =>
      (
        await call('post', '', owner, {
          name,
          userIds: people.map(({ user }) => user.id),
        }).expect(201)
      ).body;
    const write = (socket: Socket, id: string, text: string, extra = {}) =>
      socket.timeout(3000).emitWithAck('message:send', {
        conversationId: id,
        clientId: randomUUID(),
        text,
        ...extra,
      });
    const view = async (account: Account, id: string) =>
      (await get(`/conversations/${id}`, account).expect(200)).body;
    const memberIds = (group: { members: { id: string }[] }) =>
      group.members.map(({ id }) => id).sort();
    const ids = (...accounts: Account[]) =>
      accounts.map(({ user }) => user.id).sort();

    it('создаёт группу, и её сразу видят все участники', async () => {
      const [bobSocket, eveSocket] = [await connect(bob), await connect(eve)];
      const events = [
        once(bobSocket, 'message:new'),
        once(eveSocket, 'message:new'),
      ];
      const group = await create(ann, ' Поход ', bob, eve, ann);
      expect(group).toMatchObject({
        saved: false,
        peer: { displayName: 'Поход', avatarUrl: null },
        group: { ownerId: ann.user.id },
        unreadCount: 0,
      });
      expect(memberIds(group.group)).toEqual(ids(ann, bob, eve));
      for (const event of events) {
        expect(await event).toMatchObject({
          conversationId: group.id,
          senderName: 'ann',
          event: { type: 'created', actor: 'ann', title: 'Поход' },
        });
      }
      const [first] = (await get('/conversations', bob)).body;
      expect(first).toMatchObject({ id: group.id, unreadCount: 1 });
      // Личный диалог от этого не изменился
      expect((await view(ann, conversationId)).group).toBeNull();
    });

    it('не создаёт группу без участников, без названия и с чужим id', async () => {
      const attempt = (name: string, userIds: string[]) =>
        call('post', '', ann, { name, userIds });
      await attempt('Поход', []).expect(400);
      await attempt('Поход', [ann.user.id]).expect(400);
      await attempt(' ', [bob.user.id]).expect(400);
      await attempt('Поход', [randomUUID()]).expect(404);
      const crowd = Array.from({ length: 200 }, () => randomUUID());
      await attempt('Поход', crowd).expect(400);
      await request(url).post('/api/groups').send({}).expect(401);
    });

    it('доставляет сообщения всем и отмечает, когда прочёл хоть один', async () => {
      const { id } = await create(ann, 'Работа', bob, eve);
      const [annSocket, bobSocket, eveSocket] = [
        await connect(ann),
        await connect(bob),
        await connect(eve),
      ];
      const isHello = (m: { text: string }) => m.text === 'всем привет';
      const events = [bobSocket, eveSocket].map((socket) =>
        once(socket, 'message:new', isHello),
      );
      const { message } = await write(annSocket, id, 'всем привет');
      for (const event of events) {
        expect(await event).toMatchObject({
          senderId: ann.user.id,
          senderName: 'ann',
          event: null,
        });
      }
      expect((await view(ann, id)).peerLastReadId).toBe(0);
      const read = once(annSocket, 'message:read');
      bobSocket.emit('message:read', {
        conversationId: id,
        messageId: message.id,
      });
      await read;
      expect((await view(ann, id)).peerLastReadId).toBe(message.id);
      expect((await view(bob, id)).unreadCount).toBe(0);
      expect((await view(eve, id)).unreadCount).toBe(2);

      const typing = [annSocket, eveSocket].map((s) => once(s, 'typing'));
      bobSocket.emit('typing', { conversationId: id, typing: true });
      for (const event of typing) {
        expect(await event).toMatchObject({ userId: bob.user.id });
      }
    });

    it('посторонний не видит ни группу, ни сообщения, ни файлы', async () => {
      const { id } = await create(ann, 'Тайная', bob);
      const [annSocket, eveSocket] = [await connect(ann), await connect(eve)];
      let leaked = false;
      for (const event of ['message:new', 'group:updated', 'typing']) {
        eveSocket.on(event, () => (leaked = true));
      }
      const upload = await request(url)
        .post('/api/attachments')
        .set('Authorization', `Bearer ${ann.token}`)
        .set('Content-Type', 'application/octet-stream')
        .set(
          'X-Attachment',
          encodeURIComponent(
            JSON.stringify({ kind: 'file', name: 'план.txt', type: '' }),
          ),
        )
        .send(Buffer.from('план'))
        .expect(201);
      const { message } = await write(annSocket, id, 'план', {
        attachmentId: upload.body.id,
      });
      annSocket.emit('typing', { conversationId: id, typing: true });
      await call('patch', `/${id}`, ann, { name: 'Ещё тайнее' }).expect(200);

      await get(`/conversations/${id}`, eve).expect(404);
      await get(`/conversations/${id}/messages`, eve).expect(404);
      await file(message.attachment.url, eve).expect(404);
      await file(message.attachment.url, bob).expect(200);
      expect((await write(eveSocket, id, 'пустите')).ok).toBe(false);
      await call('patch', `/${id}`, eve, { name: 'Моя' }).expect(404);
      await call('post', `/${id}/members`, eve, {
        userIds: [eve.user.id],
      }).expect(404);
      await call('delete', `/${id}/members/${bob.user.id}`, eve).expect(404);
      await call('delete', `/${id}`, eve).expect(404);
      expect(leaked).toBe(false);

      // Исключили: доступ к файлу и переписке пропадает сразу
      await call('delete', `/${id}/members/${bob.user.id}`, ann).expect(204);
      await file(message.attachment.url, bob).expect(404);
      await get(`/conversations/${id}/messages`, bob).expect(404);
    });

    it('название и фото меняет только создатель, видят это все', async () => {
      const { id } = await create(ann, 'Черновик', bob);
      const bobSocket = await connect(bob);
      await call('patch', `/${id}`, bob, { name: 'Захват' }).expect(403);

      const renamed = once(bobSocket, 'group:updated');
      await call('patch', `/${id}`, ann, { name: 'Чистовик' }).expect(200);
      expect(await renamed).toMatchObject({
        conversationId: id,
        name: 'Чистовик',
        ownerId: ann.user.id,
      });

      const png = Buffer.from('\x89PNG\r\n\x1a\nданные', 'latin1');
      const setPhoto = (account: Account, data: Buffer) =>
        request(url)
          .put(`/api/groups/${id}/avatar`)
          .set('Authorization', `Bearer ${account.token}`)
          .set('Content-Type', 'image/png')
          .send(data);
      await setPhoto(bob, png).expect(403);
      await setPhoto(ann, Buffer.from('<html>')).expect(400);
      const { peer } = (await setPhoto(ann, png).expect(200)).body;
      const photo = await request(url).get(peer.avatarUrl).expect(200);
      expect(photo.body.equals(png)).toBe(true);
      const cleared = await call('delete', `/${id}/avatar`, ann).expect(200);
      expect(cleared.body.peer.avatarUrl).toBeNull();
      await request(url).get(peer.avatarUrl).expect(404);

      const { messages } = (await get(`/conversations/${id}/messages`, bob))
        .body;
      expect(
        messages.map((m: { event: { type: string } }) => m.event.type),
      ).toEqual(['created', 'renamed', 'photo', 'photo-removed']);
    });

    it('добавляет людей: прошлое они видят, но не как непрочитанное', async () => {
      const { id } = await create(ann, 'Растём', bob);
      const [bobSocket, eveSocket] = [await connect(bob), await connect(eve)];
      await write(bobSocket, id, 'до евы');
      const joined = once(eveSocket, 'message:new');
      const updated = once(bobSocket, 'group:updated');
      const add = () =>
        call('post', `/${id}/members`, bob, { userIds: [eve.user.id] });
      await add().expect(200);
      expect(await joined).toMatchObject({
        event: { type: 'added', actor: 'bob', people: ['Ева'] },
      });
      expect(memberIds(await updated)).toEqual(ids(ann, bob, eve));
      const seen = await view(eve, id);
      expect(seen.unreadCount).toBe(1);
      const { messages } = (await get(`/conversations/${id}/messages`, eve))
        .body;
      expect(messages).toHaveLength(3);
      // Кто уже в группе, второй раз не добавляется
      expect((await add().expect(200)).body.lastMessage).toEqual(
        seen.lastMessage,
      );
    });

    it('исключает только создатель, а выйти может каждый', async () => {
      const { id } = await create(ann, 'Расходимся', bob, eve);
      const member = (target: Account) => `/${id}/members/${target.user.id}`;
      await call('delete', member(eve), bob).expect(403);

      const folder = await request(url)
        .post('/api/folders')
        .set('Authorization', `Bearer ${eve.token}`)
        .send({ name: 'Группы', conversationIds: [id] })
        .expect(201);
      const eveSocket = await connect(eve);
      const closed = once(eveSocket, 'conversation:deleted');
      await call('delete', member(eve), ann).expect(204);
      expect(await closed).toEqual({ conversationId: id });
      const folders = (await get('/folders', eve)).body as { id: string }[];
      expect(folders.find((f) => f.id === folder.body.id)).toMatchObject({
        conversationIds: [],
      });
      await call('delete', member(eve), ann).expect(404);

      // Создатель вышел: группа достаётся тому, кто в ней дольше
      await call('delete', member(ann), ann).expect(204);
      const left = await view(bob, id);
      expect(left.group).toMatchObject({ ownerId: bob.user.id });
      expect(left.saved).toBe(false);
      expect(left.lastMessage.event).toEqual({ type: 'left', actor: 'ann' });
      const { messages } = (await get(`/conversations/${id}/messages`, bob))
        .body;
      expect(messages[0].senderName).toBe('ann');

      await call('delete', member(bob), bob).expect(204);
      const [rows] = await server.db.query(
        `SELECT 1 FROM conversations WHERE id = '${id}'`,
      );
      expect(rows).toHaveLength(0);
    });

    it('чужое сообщение у всех удаляет только создатель, записи не удаляет никто', async () => {
      const { id, lastMessage } = await create(ann, 'Порядок', bob, eve);
      const [annSocket, bobSocket, eveSocket] = [
        await connect(ann),
        await connect(bob),
        await connect(eve),
      ];
      const { message } = await write(bobSocket, id, 'лишнее');
      const remove = (socket: Socket, messageId: number) =>
        socket
          .timeout(3000)
          .emitWithAck('message:delete', { messageId, forEveryone: true });
      expect((await remove(eveSocket, message.id)).ok).toBe(false);
      const gone = once(eveSocket, 'message:deleted');
      expect((await remove(annSocket, message.id)).ok).toBe(true);
      expect(await gone).toMatchObject({ messageId: message.id });
      expect((await remove(annSocket, lastMessage.id)).ok).toBe(false);
      const forward = await annSocket
        .timeout(3000)
        .emitWithAck('message:forward', {
          messageId: lastMessage.id,
          clientId: randomUUID(),
        });
      expect(forward.ok).toBe(false);
      const clear = await bobSocket
        .timeout(3000)
        .emitWithAck('conversation:delete', {
          conversationId: id,
          forEveryone: true,
        });
      expect(clear.ok).toBe(false);
    });

    it('создатель удаляет группу у всех вместе с файлами', async () => {
      const { id } = await create(ann, 'Ненадолго', bob);
      const [annSocket, bobSocket] = [await connect(ann), await connect(bob)];
      const upload = await request(url)
        .post('/api/attachments')
        .set('Authorization', `Bearer ${ann.token}`)
        .set('Content-Type', 'application/octet-stream')
        .set(
          'X-Attachment',
          encodeURIComponent(
            JSON.stringify({ kind: 'file', name: 'a.txt', type: '' }),
          ),
        )
        .send(Buffer.from('a'))
        .expect(201);
      await write(annSocket, id, '', { attachmentId: upload.body.id });
      expect(existsSync(join(uploads, upload.body.id))).toBe(true);
      await call('delete', `/${id}`, bob).expect(403);
      const closed = once(bobSocket, 'conversation:deleted');
      await call('delete', `/${id}`, ann).expect(204);
      expect(await closed).toEqual({ conversationId: id });
      expect(existsSync(join(uploads, upload.body.id))).toBe(false);
      await get(`/conversations/${id}`, ann).expect(404);
    });

    it('название и записи о группе хранит зашифрованными', async () => {
      const { id } = await create(ann, 'Сюрприз', bob);
      const [rows] = await server.db.query(
        `SELECT c.name, m.text, m.event FROM conversations c
         JOIN messages m ON m.conversation_id = c.id WHERE c.id = '${id}'`,
      );
      expect(JSON.stringify(rows)).not.toContain('Сюрприз');
    });

    it('базу, созданную до групп, дополняет и ничего в ней не меняет', async () => {
      const { db } = server;
      const columns = async () =>
        (
          await db.query(
            `SELECT table_name, column_name, data_type, is_nullable, column_default
             FROM information_schema.columns WHERE table_schema = 'public'
             ORDER BY table_name, column_name`,
          )
        )[0];
      const constraints = async () =>
        (
          await db.query(
            `SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
             WHERE connamespace = 'public'::regnamespace ORDER BY conname`,
          )
        )[0];
      await db.query('DELETE FROM conversations WHERE direct_key IS NULL');
      const chats = (await get('/conversations', ann).expect(200)).body;
      const schema = [await columns(), await constraints()];

      await db.query(
        `ALTER TABLE conversations DROP COLUMN name, DROP COLUMN avatar_id,
           DROP COLUMN owner_id, ALTER COLUMN direct_key SET NOT NULL;
         ALTER TABLE conversation_participants DROP COLUMN joined_message_id;
         ALTER TABLE messages DROP COLUMN event;
         ALTER TABLE avatars DROP COLUMN conversation_id,
           ALTER COLUMN user_id SET NOT NULL;`,
      );
      await upgradeTables(db);
      // Второй раз делать уже нечего
      await upgradeTables(db);
      expect([await columns(), await constraints()]).toEqual(schema);
      expect((await get('/conversations', ann).expect(200)).body).toEqual(
        chats,
      );
      await create(ann, 'Первая', bob);
    });
  });
});
