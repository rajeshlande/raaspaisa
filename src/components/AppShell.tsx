import { useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, CreditCard, TrendingUp, HandCoins, Wallet, Users,
  BarChart3, Settings2, Settings, UserCircle, Ellipsis, Plus, PanelLeftClose, PanelLeftOpen, type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../hooks/auth';

interface MenuItem { to: string; label: string; icon: LucideIcon }

export const MENU: MenuItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/credit-cards', label: 'Credit cards', icon: CreditCard },
  { to: '/networth', label: 'Net worth', icon: TrendingUp },
  { to: '/lending', label: 'Lending / Borrowing', icon: HandCoins },
  { to: '/accounts', label: 'Accounts', icon: Wallet },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/configuration', label: 'Configuration', icon: Settings2 },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

const BOTTOM = ['/', '/transactions', '/settings'];

function sideLinkClass(isActive: boolean, collapsed: boolean) {
  return `flex min-h-11 items-center gap-3 rounded-lg text-sm ${collapsed ? 'justify-center' : 'px-3'} ${isActive ? 'bg-gray-100 font-medium text-gray-900' : 'text-gray-700 hover:bg-gray-50'}`;
}

function BottomTab({ to, label, icon: Icon, end }: { to: string; label: string; icon: LucideIcon; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
      <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
      <span>{label}</span>
    </NavLink>
  );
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
        <div className={`flex h-14 items-center px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <span className="flex min-w-0 items-center gap-2">
            <img src="/app-icon-white.png" alt={collapsed ? 'Raas Paisa' : ''} aria-hidden={collapsed ? undefined : true} className="size-8 shrink-0 rounded-lg" />
            {!collapsed && <span className="truncate font-semibold">Raas Paisa</span>}
          </span>
          <button onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="grid min-h-11 min-w-11 place-items-center rounded-lg text-gray-700 hover:bg-gray-100">
            {collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
          </button>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
          {MENU.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} title={collapsed ? label : undefined} className={({ isActive }) => sideLinkClass(isActive, collapsed)}>
              <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
              {collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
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
          <BottomTab to="/" label="Home" icon={LayoutDashboard} end />
          <BottomTab to="/transactions" label="Transactions" icon={ArrowLeftRight} />
          <Link to="/transactions/new" aria-label="Add transaction" className="-mt-6 justify-self-center grid h-14 w-14 place-items-center rounded-full bg-gray-900 text-white shadow-md">
            <Plus size={26} aria-hidden="true" />
          </Link>
          <BottomTab to="/settings" label="Settings" icon={Settings} />
          <button onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-gray-600">
            <Ellipsis aria-hidden="true" size={22} strokeWidth={1.75} />
            <span>More</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div role="dialog" aria-modal="true" aria-label="More" className="fixed inset-0 z-40 flex items-end bg-black/30 md:hidden" onClick={() => setMoreOpen(false)}>
          <div className="w-full rounded-t-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex justify-between"><span className="font-medium">More</span><button onClick={() => setMoreOpen(false)} className="min-h-11 px-3">Close</button></div>
            <ul className="grid gap-1">
              {rest.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} onClick={() => setMoreOpen(false)} className={`${sideLinkClass(location.pathname === to, false)}`}>
                    <Icon aria-hidden="true" size={20} strokeWidth={1.75} />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
