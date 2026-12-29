import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  CreditCard,
  FileText,
  PiggyBank,
  Ellipsis,
  Home,
  HandCoins,
  Landmark,
  LineChart,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/auth";
import { useAccounts } from "@/hooks/data";
import { usePrivacy } from "@/hooks/privacy";
import { cn } from "@/lib/utils";
import { Button, LoadingBlock, Modal } from "@/components/ui";

const NAV = [
  { to: "/", label: "Dashboard", icon: Home, end: true },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/accounts", label: "Accounts", icon: Landmark },
  { to: "/networth", label: "Networth", icon: LineChart },
  { to: "/cards", label: "Credit cards", icon: CreditCard },
  { to: "/lending", label: "Lending", icon: HandCoins },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/settings", label: "Settings", icon: Settings },
];

// Mobile bottom bar: Dashboard and Transactions, the centred Add button, then More and Settings.
// The remaining destinations sit behind More.
const MOBILE_LEFT = NAV.filter((n) => ["/", "/transactions"].includes(n.to));
const MOBILE_RIGHT = NAV.filter((n) => ["/settings"].includes(n.to));
const MORE_NAV = NAV.filter((n) => ["/accounts", "/networth", "/cards", "/lending", "/contacts", "/budgets", "/reports"].includes(n.to));

const SIDEBAR_KEY = "raaspaisa-sidebar";

/** Redirects anonymous visitors to /login, preserving where they were headed. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="mx-auto max-w-[960px] p-md">
        <LoadingBlock label="Checking your session" />
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export function AppShell() {
  const { session, signOut } = useAuth();
  const email = session?.user.email ?? "";
  const navigate = useNavigate();
  const accounts = useAccounts();
  // The mobile Add button opens the full-screen Add Transaction page.
  const onAdd = () => {
    if (accounts.isLoading) return;
    navigate((accounts.data ?? []).length > 0 ? "/transactions/new" : "/accounts");
  };
  const { hidden } = usePrivacy();
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === "collapsed";
    } catch {
      return false;
    }
  });
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "expanded");
      } catch {
        /* storage unavailable: the choice lasts for this visit only */
      }
      return next;
    });
  };
  const location = useLocation();
  const moreActive = MORE_NAV.some((n) => location.pathname.startsWith(n.to));

  return (
    <div className="min-h-dvh bg-background md:flex">
      {/* Keyboard users jump past the navigation to the page content. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-md focus:top-md focus:z-[200] focus:rounded-md focus:bg-surface focus:px-md focus:py-sm focus:text-[14px] focus:font-medium focus:text-on-surface focus:outline-2 focus:outline-offset-2 focus:outline-tertiary"
      >
        Skip to content
      </a>
      {/* Desktop sidebar: full width, or a 64 px icon rail when collapsed (remembered per browser). */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col gap-xs border-r border-border-subtle bg-background md:sticky md:top-0 md:flex md:h-dvh [transition-property:width] [transition-duration:var(--duration-enter)] ease-calm",
          collapsed ? "md:w-[64px] md:p-sm" : "md:w-[218px] md:p-md",
        )}
      >
        <div className={cn("mb-md flex items-center gap-sm", collapsed ? "justify-center" : "px-sm")}>
          <span aria-hidden="true" className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-md bg-primary text-[16px] font-medium text-on-primary">₹</span>
          {!collapsed && <span className="truncate text-[16px] font-medium">Raas Paisa</span>}
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "flex min-h-[44px] items-center gap-sm rounded-md text-[14px] font-medium text-secondary hover:text-on-surface",
            collapsed ? "justify-center" : "px-sm",
          )}
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          {!collapsed && <span>Collapse</span>}
        </button>
        <nav aria-label="Main">
          <ul className="flex flex-col gap-xs">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-[44px] items-center gap-sm rounded-md text-[14px] font-medium text-secondary transition-[transform,color] [transition-duration:var(--duration-exit)] active:scale-[0.98] hover:text-on-surface",
                      collapsed ? "justify-center px-0" : "px-sm",
                      isActive && "bg-surface-muted text-on-surface",
                    )
                  }
                >
                  <item.icon size={18} aria-hidden="true" className="shrink-0" />
                  {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={cn("mt-auto flex flex-col gap-sm", collapsed ? "items-center" : "px-sm")}>
          {!collapsed && <span className="truncate text-[12px] text-secondary">{email}</span>}
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
            className={cn(
              "flex min-h-[44px] items-center gap-sm rounded-md text-[14px] font-medium text-secondary hover:text-on-surface",
              collapsed ? "justify-center" : "text-left",
            )}
          >
            {collapsed ? <LogOut size={18} aria-hidden="true" /> : "Sign out"}
          </button>
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="w-full min-w-0 flex-1 focus:outline-none px-md pb-[96px] pt-md md:px-lg md:pb-lg md:pt-lg">
        <div className="mx-auto w-full max-w-[960px]">
          {/* Keyed on the hide-values flag, so every page re-renders its amounts when it changes. */}
          <Outlet key={hidden ? "values-hidden" : "values-shown"} />
        </div>
      </main>

      {/* Mobile Add button: raised notch centred on the top edge of the bottom bar (bar is 56px tall). */}
      <Button
        type="button"
        onClick={onAdd}
        aria-label="Add transaction"
        className="fixed left-1/2 z-[110] h-[56px] w-[56px] -translate-x-1/2 rounded-full px-0 shadow-float ring-4 ring-background md:hidden bottom-[calc(28px+env(safe-area-inset-bottom))]"
      >
        <Plus size={24} aria-hidden="true" />
      </Button>

      <Modal open={moreOpen} title="More" onClose={() => setMoreOpen(false)}>
        <nav aria-label="More pages">
          <ul className="flex flex-col gap-xs">
            {MORE_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-[44px] items-center gap-sm rounded-md px-sm text-[14px] font-medium text-secondary transition-[transform,color] [transition-duration:var(--duration-exit)] active:scale-[0.98] hover:text-on-surface",
                      isActive && "bg-surface-muted text-on-surface",
                    )
                  }
                >
                  <item.icon size={18} aria-hidden="true" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </Modal>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-[100] border-t border-border-subtle bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid max-w-[560px] grid-cols-5">
          {MOBILE_LEFT.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-xs text-[12px] font-medium text-secondary transition-transform [transition-duration:var(--duration-exit)] active:scale-[0.96]",
                    isActive && "text-on-surface",
                  )
                }
              >
                <item.icon size={20} aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
          ))}
          {/* Gap for the centred Add button. */}
          <li aria-hidden="true" />
          <li className="flex-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex min-h-[56px] w-full flex-col items-center justify-center gap-xs text-[12px] font-medium text-secondary",
                (moreActive || moreOpen) && "text-on-surface",
              )}
            >
              <Ellipsis size={20} aria-hidden="true" />
              More
            </button>
          </li>
          {MOBILE_RIGHT.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-xs text-[12px] font-medium text-secondary transition-transform [transition-duration:var(--duration-exit)] active:scale-[0.96]",
                    isActive && "text-on-surface",
                  )
                }
              >
                <item.icon size={20} aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
