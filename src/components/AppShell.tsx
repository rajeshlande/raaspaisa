import { useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { useAuth } from '../hooks/auth';

export const MENU = [
  { to: '/', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/credit-cards', label: 'Credit cards' },
  { to: '/networth', label: 'Net worth' },
  { to: '/lending', label: 'Lending / Borrowing' },
  { to: '/accounts', label: 'Accounts' },
  { to: '/contacts', label: 'Contacts' },
  { to: '/reports', label: 'Reports' },
  { to: '/configuration', label: 'Configuration' },
  { to: '/settings', label: 'Settings' },
  { to: '/profile', label: 'Profile' },
];

const BOTTOM = ['/', '/transactions', '/settings'];

function linkClass(isActive: boolean) {
  return `flex min-h-11 items-center rounded-lg px-3 text-sm ${isActive ? 'bg-gray-100 font-medium text-gray-900' : 'text-gray-700 hover:bg-gray-50'}`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('raaspaisa-sidebar') === 'collapsed');
  const [moreOpen, setMoreOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem('raaspaisa-sidebar', c ? 'open' : 'collapsed');
      return !c;
    });
  };
  const rest = MENU.filter((m) => !BOTTOM.includes(m.to));

  return (
    <div className="min-h-dvh bg-gray-50 text-gray-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>

      <aside className={`fixed inset-y-0 left-0 hidden border-r border-gray-200 bg-white md:flex md:flex-col ${collapsed ? 'md:w-16' : 'md:w-56'}`}>
        <div className="flex h-14 items-center justify-between px-3">
          {!collapsed && <span className="font-semibold">Raas Paisa</span>}
          <button onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="min-h-11 min-w-11 rounded-lg hover:bg-gray-100">
            {collapsed ? '»' : '«'}
          </button>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to === '/'} title={m.label} className={({ isActive }) => linkClass(isActive)}>
              {collapsed ? m.label.charAt(0) : m.label}
            </NavLink>
          ))}
        </nav>
        {!collapsed && <p className="truncate border-t border-gray-200 p-3 text-xs text-gray-600">{user?.email}</p>}
      </aside>

      <div className={collapsed ? 'md:pl-16' : 'md:pl-56'}>
        <main id="main" tabIndex={-1} className="pb-28 md:pb-8">{children}</main>
      </div>

      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="relative grid grid-cols-5 items-center">
          <NavLink to="/" end className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center text-xs ${isActive ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>Dashboard</NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center text-xs ${isActive ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>Transactions</NavLink>
          <Link to="/transactions/new" aria-label="Add transaction" className="justify-self-center -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-gray-900 text-3xl text-white shadow-md">+</Link>
          <NavLink to="/settings" className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center text-xs ${isActive ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>Settings</NavLink>
          <button onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className="flex min-h-14 flex-col items-center justify-center text-xs text-gray-600">More</button>
        </div>
      </nav>

      {moreOpen && (
        <div role="dialog" aria-modal="true" aria-label="More" className="fixed inset-0 z-40 flex items-end bg-black/30 md:hidden" onClick={() => setMoreOpen(false)}>
          <div className="w-full rounded-t-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex justify-between"><span className="font-medium">More</span><button onClick={() => setMoreOpen(false)} className="min-h-11 px-3">Close</button></div>
            <ul className="grid gap-1">
              {rest.map((m) => (
                <li key={m.to}><Link to={m.to} onClick={() => setMoreOpen(false)} className={linkClass(location.pathname === m.to)}>{m.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
