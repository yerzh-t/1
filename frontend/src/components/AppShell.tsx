import type { ReactNode } from 'react';
import { Bell, Building2, LayoutDashboard, ScrollText, ShieldCheck } from 'lucide-react';
import type { DemoRole } from '../types';
import { RoleSwitcher } from './RoleSwitcher';

type ViewKey = 'dashboard' | 'requests' | 'audit';

interface AppShellProps {
  activeView: ViewKey;
  onChangeView: (view: ViewKey) => void;
  children: ReactNode;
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

const navigationItems: Array<{ key: ViewKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
  { key: 'requests', label: 'Requests', icon: Building2 },
  { key: 'audit', label: 'Audit Trail', icon: ScrollText }
];

export function AppShell(props: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="side-rail">
        <div className="brand-block">
          <div className="brand-badge">SAP</div>
          <div>
            <p className="eyebrow">Enterprise Procurement</p>
            <h1>Approval Cockpit</h1>
          </div>
        </div>

        <nav className="side-nav" aria-label="Primary">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = item.key === props.activeView;
            return (
              <button
                key={item.key}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => props.onChangeView(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rail-card">
          <ShieldCheck size={20} />
          <div>
            <p className="rail-card-title">Approval Policy</p>
            <p className="rail-card-copy">
              Requests above EUR 7,500 require finance review before completion.
            </p>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Internal Tooling Workspace</p>
            <h2>SAP Procurement Approval Cockpit</h2>
          </div>

          <div className="topbar-actions">
            <button type="button" className="icon-button" aria-label="Notifications">
              <Bell size={18} />
            </button>

            <RoleSwitcher
              currentUser={props.currentUser}
              availableUsers={props.availableUsers}
              onChangeUser={props.onChangeUser}
            />
          </div>
        </header>

        <main className="workspace-content">{props.children}</main>
      </div>
    </div>
  );
}
