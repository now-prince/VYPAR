import { BookOpen, CalendarDays, Home, Menu, Plus, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  isPrimary?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/add-trade', label: 'Add Trade', icon: Plus, isPrimary: true },
  { to: '/party-ledger', label: 'Party Ledger', icon: BookOpen },
  { to: '/more', label: 'More', icon: Menu },
];

export function AppShell() {
  return (
    <div className="app-shell">
      <aside className="sidebar-nav" aria-label="Primary navigation">
        <div className="sidebar-brand">WYPAR</div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              className={`sidebar-link${item.isPrimary ? ' sidebar-link--primary' : ''}`}
            >
              <Icon size={20} strokeWidth={1.85} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </aside>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              aria-label={item.label}
              className={`nav-item${item.isPrimary ? ' nav-item--primary' : ''}`}
            >
              <Icon size={22} strokeWidth={1.85} aria-hidden="true" />
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
