import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { motion, MotionConfig } from 'motion/react';
import { Drawer } from '@base-ui/react/drawer';
import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, CreditCard, TrendingUp, HandCoins, Wallet, Users, BarChart3, Settings2, Settings, Ellipsis, Plus, PanelLeftClose, PanelLeftOpen, type LucideIcon, Inbox, Gift, Repeat, Coins,
} from 'lucide-react';
import { useAuth } from '../hooks/auth';

interface MenuItem { to: string; label: string; icon: LucideIcon }
interface MenuSection { title: string; items: MenuItem[] }

export const MENU_SECTIONS: MenuSection[] = [
  {
    title: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
      { to: '/inbox', label: 'Inbox', icon: Inbox },
      { to: '/rewards', label: 'Rewards', icon: Gift },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/networth', label: 'Net worth', icon: TrendingUp },
    ],
  },
  {
    title: 'Money',
    items: [
      { to: '/accounts', label: 'Accounts', icon: Wallet },
      { to: '/credit-cards', label: 'Credit cards', icon: CreditCard },
      { to: '/budgets', label: 'Budgets', icon: PiggyBank },
      { to: '/subscriptions', label: 'Subscriptions', icon: Repeat },
      { to: '/investments', label: 'Investments', icon: Coins },
      { to: '/lending', label: 'Lending / Borrowing', icon: HandCoins },
      { to: '/contacts', label: 'Contacts', icon: Users },
    ],
  },
  {
    title: 'Setup',
    items: [{ to: '/configuration', label: 'Configuration', icon: Settings2 }],
  },
  {
    title: 'Account',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const MENU: MenuItem[] = MENU_SECTIONS.flatMap((s) => s.items);

// Items shown in the mobile bottom bar. The rest appear under More.
const BOTTOM = ['/', '/transactions', '/settings'];

// The active highlight slides between items instead of jumping.
const PILL = { type: 'spring', stiffness: 420, damping: 38 } as const;

function sideLinkClass(isActive: boolean, collapsed: boolean) {
  const base = 'relative isolate flex min-h-11 items-center gap-3 rounded-lg text-sm transition-colors';
  const layout = collapsed ? 'justify-center' : 'px-3';
  const state = isActive
    ? 'font-medium text-gray-900'
    : 'text-gray-900 hover:bg-gray-50 hover:text-gray-900';
  return `${base} ${layout} ${state}`;
}

function tabClass(active: boolean) {
  return `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors ${active ? 'font-medium text-gray-900' : 'text-gray-600 hover:text-gray-900'}`;
}

function tabIconClass(active: boolean) {
  return `grid h-8 w-14 place-items-center rounded-lg transition-colors ${active ? 'bg-gray-100' : ''}`;
}

function BottomTab({ to, label, icon: Icon, end }: { to: string; label: string; icon: LucideIcon; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => tabClass(isActive)}>
      {({ isActive }) => (
        <>
          <span className="relative isolate grid h-8 w-14 place-items-center rounded-lg">
            {isActive && <motion.span layoutId="tab-active" aria-hidden="true" transition={PILL} className="absolute inset-0 -z-10 rounded-lg bg-gray-100" />}
            <Icon aria-hidden="true" size={22} strokeWidth={isActive ? 2 : 1.75} />
          </span>
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('raaspaisa-sidebar') === 'collapsed');
  const [moreOpen, setMoreOpen] = useState(false);
  const { user } = useAuth();
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem('raaspaisa-sidebar', c ? 'open' : 'collapsed');
      return !c;
    });
  };
  const email = user?.email ?? '';
  const fullName = String(user?.user_metadata?.full_name ?? '').trim();
  const displayName = fullName || email.split('@')[0] || 'My account';
  const initial = (displayName[0] ?? '?').toUpperCase();
  const location = useLocation();
  const moreItems = MENU_SECTIONS.flatMap((s) => s.items).filter((m) => !BOTTOM.includes(m.to));
  const moreActive = moreItems.some((m) => location.pathname === m.to || location.pathname.startsWith(`${m.to}/`));

  // Close the More sheet when the route changes. Escape, focus and scroll lock come from the Drawer.
  useEffect(() => { setMoreOpen(false); }, [location.pathname]);

  const moreSections = MENU_SECTIONS
    .map((s) => ({ ...s, items: s.items.filter((m) => !BOTTOM.includes(m.to)) }))
    .filter((s) => s.items.length > 0);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-dvh bg-gray-50 text-gray-900">
      <Drawer.Root open={moreOpen} onOpenChange={setMoreOpen} swipeDirection="down">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>

      <aside className={`fixed inset-y-0 left-0 hidden border-r border-gray-200 bg-white transition-[width] duration-200 md:flex md:flex-col ${collapsed ? 'md:w-16' : 'md:w-56'}`}>
        <div className={`flex h-14 shrink-0 items-center px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <span className="flex min-w-0 items-center gap-2">
            <img src="/app-icon-white.png" alt={collapsed ? 'Raas Paisa' : ''} aria-hidden={collapsed ? undefined : true} className="size-8 shrink-0 rounded-lg" />
            {!collapsed && <span className="truncate font-medium">Raas Paisa</span>}
          </span>
          {!collapsed && (
            <button onClick={toggle} aria-expanded={true} aria-label="Collapse sidebar" title="Collapse sidebar" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900">
              <PanelLeftClose size={20} aria-hidden="true" />
            </button>
          )}
        </div>
        {collapsed && (
          <button onClick={toggle} aria-expanded={false} aria-label="Expand sidebar" title="Expand sidebar" className="mx-auto mb-1 grid min-h-11 min-w-11 place-items-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900">
            <PanelLeftOpen size={20} aria-hidden="true" />
          </button>
        )}
        <nav aria-label="Main" className="flex flex-1 flex-col gap-4 overflow-y-auto p-2">
          {MENU_SECTIONS.map((section, i) => (
            <div key={section.title} className="flex flex-col gap-1">
              {collapsed ? (
                i > 0 && <hr className="mx-2 mb-1 border-gray-200" />
              ) : (
                <h2 className="px-3 pb-1 text-xs font-medium text-gray-500">{section.title}</h2>
              )}
              <ul className="menu w-full p-0">
                {section.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink to={to} end={to === '/'} title={collapsed ? label : undefined} aria-label={collapsed ? label : undefined} className={({ isActive }) => sideLinkClass(isActive, collapsed)}>
                      {({ isActive }) => (
                        <>
                          {isActive && <motion.span layoutId="side-active" aria-hidden="true" transition={PILL} className="absolute inset-0 -z-10 rounded-lg bg-gray-100 shadow-[inset_3px_0_0_var(--color-blue-600)]" />}
                          <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                          {!collapsed && <span className="truncate">{label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="shrink-0 border-t border-gray-200 p-2">
          <Link
            to="/settings/profile"
            aria-label={`Account: ${displayName}${email ? `, ${email}` : ''}`}
            title={collapsed ? `${displayName}${email ? ` (${email})` : ''}` : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg hover:bg-gray-50 ${collapsed ? 'justify-center' : 'px-2 py-1.5'}`}
          >
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-gray-900 text-sm font-medium text-white">{initial}</span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-gray-900">{displayName}</span>
                {email && <span className="block truncate text-xs text-gray-600">{email}</span>}
              </span>
            )}
          </Link>
        </div>
      </aside>

      <div className={`transition-[padding] duration-200 ${collapsed ? 'md:pl-16' : 'md:pl-56'}`}>
        <main id="main" tabIndex={-1} className="pb-28 md:pb-8">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </main>
      </div>

      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="relative grid grid-cols-5 items-center">
          <BottomTab to="/" label="Home" icon={LayoutDashboard} end />
          <BottomTab to="/transactions" label="Transactions" icon={ArrowLeftRight} />
          <Link to="/transactions/new" aria-label="Add transaction" className="-mt-6 justify-self-center grid h-14 w-14 place-items-center rounded-full bg-gray-900 text-white shadow-md transition-transform active:scale-95">
            <Plus size={26} aria-hidden="true" />
          </Link>
          <BottomTab to="/settings" label="Settings" icon={Settings} />
          <Drawer.Trigger className={tabClass(moreActive || moreOpen)}>
            <span className={tabIconClass(moreActive || moreOpen)}>
              <Ellipsis aria-hidden="true" size={22} strokeWidth={moreActive || moreOpen ? 2 : 1.75} />
            </span>
            <span>More</span>
          </Drawer.Trigger>
        </div>
      </nav>

      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/30 opacity-100 transition-opacity duration-[200ms] ease-out-strong data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 md:hidden" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end md:hidden">
          <Drawer.Popup className="max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] transition-[translate,opacity] duration-[250ms] ease-out-strong [transform:translateY(var(--drawer-swipe-movement-y))] data-[ending-style]:duration-[200ms] data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full motion-reduce:translate-none motion-reduce:data-[starting-style]:translate-none motion-reduce:data-[ending-style]:translate-none">
            <Drawer.Content>
              <div className="mb-2 flex items-center justify-between">
                <Drawer.Title className="font-medium">More</Drawer.Title>
                <Drawer.Close className="min-h-11 px-3 text-gray-900">Close</Drawer.Close>
              </div>
              {moreSections.map((section) => (
                <div key={section.title} className="mt-3">
                  <h2 className="px-3 pb-1 text-xs font-medium text-gray-500">{section.title}</h2>
                  <ul className="grid gap-1">
                    {section.items.map(({ to, label, icon: Icon }) => (
                      <li key={to}>
                        <NavLink to={to} onClick={() => setMoreOpen(false)} className={({ isActive }) => sideLinkClass(isActive, false)}>
                          <Icon aria-hidden="true" size={20} strokeWidth={1.75} />{label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
      </Drawer.Root>
    </div>
    </MotionConfig>
  );
}
