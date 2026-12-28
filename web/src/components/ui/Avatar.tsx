import { initials, type User } from '@chat/shared';
import { API_URL } from '../../services/config';
import { avatarColor } from '../../utils/avatar-color';

export function Avatar({ user }: { user: User }) {
  return (
    <span
      className={user.online ? 'avatar online' : 'avatar'}
      style={{ backgroundImage: avatarColor(user.id) }}
      aria-hidden="true"
    >
      {user.avatarUrl ? (
        <img src={`${API_URL}${user.avatarUrl}`} alt="" />
      ) : (
        initials(user.displayName)
      )}
    </span>
  );
}
