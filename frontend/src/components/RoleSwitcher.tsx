import type { DemoRole } from '../types';

interface RoleSwitcherProps {
  currentUser: {
    name: string;
    role: DemoRole;
  };
  availableUsers: Array<{
    name: string;
    role: DemoRole;
  }>;
  onChangeUser: (name: string) => void;
}

export function RoleSwitcher({ currentUser, availableUsers, onChangeUser }: RoleSwitcherProps) {
  return (
    <div className="role-switcher">
      <div className="role-avatar" aria-hidden="true">
        {currentUser.name
          .split(' ')
          .map((part) => part[0])
          .join('')
          .slice(0, 2)}
      </div>

      <div className="role-meta">
        <span className="role-name">{currentUser.name}</span>
        <span className="role-label">{currentUser.role}</span>
      </div>

      <select
        aria-label="Switch demo role"
        value={currentUser.name}
        onChange={(event) => onChangeUser(event.target.value)}
      >
        {availableUsers.map((user) => (
          <option key={user.name} value={user.name}>
            {user.name} ({user.role})
          </option>
        ))}
      </select>
    </div>
  );
}
