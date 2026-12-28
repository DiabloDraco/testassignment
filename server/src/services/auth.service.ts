import type { User } from '../models/index.js';
import { unauthorized } from '../utils/http-error.js';
import type { PublicUser, UsersService } from './users.service.js';
import type { LoginDto } from '../schemas/auth.schema.js';
import { verifyPassword } from '../utils/password.js';
import type { ActiveSession, SessionsService } from './sessions.service.js';

/** Удачный вход: сам вход и профиль человека. */
export interface SignedIn {
  session: ActiveSession;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
  ) {}

  async login(dto: LoginDto): Promise<SignedIn> {
    const user = await this.users.findWithPassword(dto.username);
    // Один ответ на оба случая, чтобы нельзя было перебирать логины
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw unauthorized('Неверный логин или пароль');
    }
    return this.openSession(user);
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw unauthorized('Нужно войти заново');
    return this.users.toPublic(user);
  }

  async openSession(user: User): Promise<SignedIn> {
    return {
      session: await this.sessions.open(user.id),
      user: this.users.toPublic(user),
    };
  }

  /** Токен этого входа больше нигде не сработает. */
  logout(sessionId: string): Promise<void> {
    return this.sessions.close(sessionId);
  }
}
