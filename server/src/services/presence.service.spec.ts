import { PresenceService } from './presence.service.js';

describe('PresenceService', () => {
  it('считает человека в сети, пока открыто хотя бы одно соединение', () => {
    const presence = new PresenceService();

    expect(presence.add('ann', 'web')).toBe(true);
    expect(presence.add('ann', 'phone')).toBe(false);

    expect(presence.remove('ann', 'web')).toBe(false);
    expect(presence.isOnline('ann')).toBe(true);

    expect(presence.remove('ann', 'phone')).toBe(true);
    expect(presence.isOnline('ann')).toBe(false);
  });

  it('не сообщает об уходе дважды', () => {
    const presence = new PresenceService();
    presence.add('ann', 'web');
    presence.remove('ann', 'web');
    expect(presence.remove('ann', 'web')).toBe(false);
  });
});
