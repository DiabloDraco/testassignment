import { ipKey } from './ip-key.js';

it('сводит адреса одного человека к одному ключу', () => {
  expect(ipKey('10.0.0.7')).toBe('10.0.0.7');
  expect(ipKey('::ffff:10.0.0.7')).toBe('10.0.0.7');
  expect(ipKey('2001:db8:0:5::1')).toBe('2001:db8:0:5::/64');
  expect(ipKey('2001:0db8:0:5:a:b:c:d')).toBe('2001:db8:0:5::/64');
  expect(ipKey('2001:db8:0:6::1')).not.toBe(ipKey('2001:db8:0:5::1'));
  expect(ipKey('::1')).toBe('0:0:0:0::/64');
});
