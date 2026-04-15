import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import type { DemoRole } from '../types';

interface DemoUser {
  name: string;
  role: DemoRole;
}

interface DemoAuthContextValue {
  currentUser: DemoUser;
  availableUsers: DemoUser[];
  setCurrentUser: (user: DemoUser) => void;
}

const DEMO_USERS: DemoUser[] = [
  { name: 'Elena Fischer', role: 'Requester' },
  { name: 'Marcus Brandt', role: 'Approver' },
  { name: 'Nina Kovacs', role: 'Finance' }
];

const DemoAuthContext = createContext<DemoAuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'sap-procurement-demo-user';

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<DemoUser>(DEMO_USERS[0]);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return;
    }

    try {
      const parsedUser = JSON.parse(stored) as DemoUser;
      const matchingUser = DEMO_USERS.find(
        (user) => user.name === parsedUser.name && user.role === parsedUser.role
      );
      if (matchingUser) {
        setCurrentUserState(matchingUser);
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const setCurrentUser = (user: DemoUser) => {
    setCurrentUserState(user);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  };

  return (
    <DemoAuthContext.Provider
      value={{
        currentUser,
        availableUsers: DEMO_USERS,
        setCurrentUser
      }}
    >
      {children}
    </DemoAuthContext.Provider>
  );
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);

  if (!context) {
    throw new Error('useDemoAuth must be used within a DemoAuthProvider.');
  }

  return context;
}
