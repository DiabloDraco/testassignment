import { getLanguage, t, translateError } from './i18n';
import type {
  AttachmentGroup,
  AttachmentInfo,
  Conversation,
  Folder,
  FolderDraft,
  HistoryPage,
  PendingRegistration,
  Registration,
  Session,
  User,
} from './types';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Столько же разрешает сервер */
export const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;

const TIMEOUT_MS = 10_000;

async function request<T>(
  baseUrl: string,
  path: string,
  options: {
    token?: string;
    /** По умолчанию POST, если есть тело, иначе GET */
    method?: 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    /** Файл отправляется как есть, без JSON */
    file?: Blob;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body) headers['Content-Type'] = 'application/json';

  if (options.file) headers['Content-Type'] = options.file.type;

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let response: Response;
  let data: { message?: string | string[] } | null;
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method: options.method ?? (options.body ? 'POST' : 'GET'),
      headers,
      body:
        options.file ??
        (options.body ? JSON.stringify(options.body) : undefined),
      signal: abort.signal,
    });
    data = await response.json().catch(() => null);
  } catch {
    throw new ApiError(t('Сервер не отвечает. Проверьте подключение'), 0);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message[0]
      : data?.message;
    throw new ApiError(
      message ? translateError(message) : t('Не удалось выполнить запрос'),
      response.status,
    );
  }
  return data as T;
}

export const login = (
  baseUrl: string,
  body: { username: string; password: string },
) => request<Session>(baseUrl, '/auth/login', { body });

/** Анкета. Аккаунт появится, когда человек введёт код из письма. */
export const register = (baseUrl: string, body: Registration) =>
  request<PendingRegistration>(baseUrl, '/auth/register', {
    body: { ...body, language: getLanguage() },
  });

export const resendCode = (baseUrl: string, id: string) =>
  request<PendingRegistration>(baseUrl, '/auth/register/resend', {
    body: { id, language: getLanguage() },
  });

export const confirmRegistration = (
  baseUrl: string,
  body: { id: string; code: string },
) => request<Session>(baseUrl, '/auth/register/confirm', { body });

/** Токен этого входа перестанет работать, даже если его украли. */
export const logout = (baseUrl: string, token: string) =>
  request<null>(baseUrl, '/auth/logout', { token, body: {} });

const groupPath = (id: string) => `/groups/${encodeURIComponent(id)}`;

/** Запросы, которым нужен вход. */
export class ChatApi {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl;
    this.token = token;
  }

  conversations = () => this.get<Conversation[]>('/conversations');

  conversation = (id: string) =>
    this.get<Conversation>(`/conversations/${encodeURIComponent(id)}`);

  openDirect = (userId: string) =>
    request<Conversation>(this.baseUrl, '/conversations', {
      token: this.token,
      body: { userId },
    });

  createGroup = (name: string, userIds: string[]) =>
    request<Conversation>(this.baseUrl, '/groups', {
      token: this.token,
      body: { name, userIds },
    });

  renameGroup = (id: string, name: string) =>
    this.send<Conversation>('PATCH', groupPath(id), { name });

  setGroupAvatar = (id: string, file: Blob) =>
    request<Conversation>(this.baseUrl, `${groupPath(id)}/avatar`, {
      token: this.token,
      method: 'PUT',
      file,
    });

  removeGroupAvatar = (id: string) =>
    this.send<Conversation>('DELETE', `${groupPath(id)}/avatar`);

  addMembers = (id: string, userIds: string[]) =>
    request<Conversation>(this.baseUrl, `${groupPath(id)}/members`, {
      token: this.token,
      body: { userIds },
    });

  /** Со своим id: выйти из группы. */
  removeMember = (id: string, userId: string) =>
    this.send<null>(
      'DELETE',
      `${groupPath(id)}/members/${encodeURIComponent(userId)}`,
    );

  removeGroup = (id: string) => this.send<null>('DELETE', groupPath(id));

  history = (conversationId: string, before?: number) =>
    this.get<HistoryPage>(
      `/conversations/${encodeURIComponent(conversationId)}/messages${before ? `?before=${before}` : ''}`,
    );

  /** Сообщения диалога, в которых есть вложения нужного вида. */
  sharedAttachments = (
    conversationId: string,
    group: AttachmentGroup,
    before?: number,
  ) =>
    this.get<HistoryPage>(
      `/conversations/${encodeURIComponent(conversationId)}/messages?attachments=${group}${before ? `&before=${before}` : ''}`,
    );

  searchUsers = (query: string) =>
    this.get<User[]>(`/users?search=${encodeURIComponent(query)}`);

  me = () => this.get<User>('/auth/me');

  rename = (displayName: string) =>
    this.send<User>('PATCH', '/users/me', { displayName });

  setAvatar = (file: Blob) =>
    request<User>(this.baseUrl, '/users/me/avatar', {
      token: this.token,
      method: 'PUT',
      file,
    });

  removeAvatar = () => this.send<User>('DELETE', '/users/me/avatar');

  folders = () => this.get<Folder[]>('/folders');

  createFolder = (draft: FolderDraft) =>
    request<Folder>(this.baseUrl, '/folders', {
      token: this.token,
      body: draft,
    });

  updateFolder = (id: string, draft: FolderDraft) =>
    this.send<Folder>('PUT', `/folders/${encodeURIComponent(id)}`, draft);

  removeFolder = (id: string) =>
    this.send<null>('DELETE', `/folders/${encodeURIComponent(id)}`);

  /** XMLHttpRequest, потому что fetch не сообщает о ходе отправки. */
  uploadAttachment = (
    file: Blob,
    info: AttachmentInfo,
    onProgress: (share: number) => void,
    signal: AbortSignal,
  ): Promise<{ id: string }> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${this.baseUrl}/api/attachments`);
      xhr.responseType = 'json';
      xhr.setRequestHeader('Authorization', `Bearer ${this.token}`);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.setRequestHeader(
        'X-Attachment',
        encodeURIComponent(JSON.stringify(info)),
      );
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
      xhr.onload = () => {
        if (xhr.status === 201) resolve(xhr.response as { id: string });
        else reject(new ApiError(t('Не удалось загрузить файл'), xhr.status));
      };
      xhr.onerror = () => reject(new ApiError(t('Сервер не отвечает'), 0));
      xhr.onabort = () => reject(new ApiError(t('Отправка отменена'), 0));
      signal.addEventListener('abort', () => xhr.abort());
      if (signal.aborted) xhr.onabort(new ProgressEvent('abort'));
      else xhr.send(file);
    });

  private send<T>(
    method: 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<T> {
    return request<T>(this.baseUrl, path, { token: this.token, method, body });
  }

  private get<T>(path: string): Promise<T> {
    return request<T>(this.baseUrl, path, { token: this.token });
  }
}
