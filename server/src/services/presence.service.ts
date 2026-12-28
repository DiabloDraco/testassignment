/**
 * Кто сейчас в сети. У одного человека может быть несколько соединений
 * (веб и телефон), поэтому считаем сокеты, а не храним флаг.
 * Для нескольких экземпляров сервера это состояние нужно вынести в Redis.
 */
export class PresenceService {
  private readonly sockets = new Map<string, Set<string>>();

  /** @returns true, если пользователь только что появился в сети */
  add(userId: string, socketId: string): boolean {
    const current = this.sockets.get(userId);
    if (current) {
      current.add(socketId);
      return false;
    }
    this.sockets.set(userId, new Set([socketId]));
    return true;
  }

  /** @returns true, если закрылось последнее соединение пользователя */
  remove(userId: string, socketId: string): boolean {
    const current = this.sockets.get(userId);
    if (!current?.delete(socketId) || current.size > 0) return false;
    this.sockets.delete(userId);
    return true;
  }

  isOnline(userId: string): boolean {
    return this.sockets.has(userId);
  }

  onlineIds(): string[] {
    return [...this.sockets.keys()];
  }
}
