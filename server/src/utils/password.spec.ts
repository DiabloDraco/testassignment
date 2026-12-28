import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('принимает верный пароль и отвергает неверный', async () => {
    const hash = await hashPassword('пароль-123');
    expect(await verifyPassword('пароль-123', hash)).toBe(true);
    expect(await verifyPassword('пароль-124', hash)).toBe(false);
  });

  it('солит: одинаковые пароли дают разные хеши', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });
});
