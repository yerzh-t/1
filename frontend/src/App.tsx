import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { useDemoAuth } from './context/DemoAuthContext';
import { AuditPage } from './pages/AuditPage';
import { DashboardPage } from './pages/DashboardPage';
import { RequestsPage } from './pages/RequestsPage';

type ViewKey = 'dashboard' | 'requests' | 'audit';

export default function App() {
  const { currentUser, availableUsers, setCurrentUser } = useDemoAuth();
  const [activeView, setActiveView] = useState<ViewKey>('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleChangeUser = (name: string) => {
    const nextUser = availableUsers.find((user) => user.name === name);
    if (nextUser) {
      setCurrentUser(nextUser);
      setRefreshKey((current) => current + 1);
    }
  };

  const refreshData = () => setRefreshKey((current) => current + 1);

  return (
    <AppShell
      activeView={activeView}
      onChangeView={setActiveView}
      currentUser={currentUser}
      availableUsers={availableUsers}
      onChangeUser={handleChangeUser}
    >
      {activeView === 'dashboard' ? (
        <DashboardPage currentUser={currentUser} refreshKey={refreshKey} />
      ) : null}

      {activeView === 'requests' ? (
        <RequestsPage currentUser={currentUser} refreshKey={refreshKey} onDataChanged={refreshData} />
      ) : null}

      {activeView === 'audit' ? <AuditPage currentUser={currentUser} refreshKey={refreshKey} /> : null}
    </AppShell>
  );
}
