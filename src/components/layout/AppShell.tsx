import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useCallback, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  CreditCard,
  Ellipsis,
  Home,
  HandCoins,
  Landmark,
  LineChart,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/auth";
import { useAccounts, useCategories, useTransactions } from "@/hooks/data";
import { cn } from "@/lib/utils";
import { Button, LoadingBlock, Modal } from "@/components/ui";
import { TransactionForm } from "@/pages/Transactions";

const NAV = [
  { to: "/", label: "Dashboard", icon: Home, end: true },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/accounts", label: "Accounts", icon: Landmark },
  { to: "/networth", label: "Networth", icon: LineChart },
  { to: "/cards", label: "Credit cards", icon: CreditCard },
  { to: "/lending", label: "Lending", icon: HandCoins },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
];

// Mobile bottom bar: Dashboard and Transactions, the centred Add button, then More and Settings.
// The remaining destinations sit behind More.
const MOBILE_LEFT = NAV.filter((n) => ["/", "/transactions"].includes(n.to));
const MOBILE_RIGHT = NAV.filter((n) => ["/settings"].includes(n.to));
const MORE_NAV = NAV.filter((n) => ["/accounts", "/networth", "/cards", "/lending", "/contacts"].includes(n.to));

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
  const categories = useCategories();
  const transactions = useTransactions();
  const [adding, setAdding] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const moreActive = MORE_NAV.some((n) => location.pathname.startsWith(n.to));
  const closeAdd = useCallback(() => setAdding(false), []);
  const hasAccounts = (accounts.data ?? []).length > 0;

  // Need an account before a transaction can be saved. Send the user to create one.
  const onAdd = () => {
    if (accounts.isLoading || categories.isLoading || transactions.isLoading) return;
    if (!hasAccounts) return navigate("/accounts");
    setAdding(true);
  };

  return (
    <div className="min-h-dvh bg-background md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-[248px] shrink-0 flex-col gap-xs border-r border-border-subtle bg-background p-md md:sticky md:top-0 md:flex md:h-dvh">
        <div className="mb-md flex items-center gap-sm px-sm">
          <span aria-hidden="true" className="flex h-[32px] w-[32px] items-center justify-center rounded-md bg-primary text-[16px] font-medium text-on-primary">₹</span>
          <span className="text-[16px] font-medium">Raas Paisa</span>
        </div>
        <nav aria-label="Main">
          <ul className="flex flex-col gap-xs">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-[44px] items-center gap-sm rounded-md px-sm text-[14px] font-medium text-secondary hover:text-on-surface",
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
        <div className="mt-auto flex flex-col gap-sm px-sm">
          <span className="truncate text-[12px] text-secondary">{email}</span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-[44px] rounded-md text-left text-[14px] font-medium text-secondary hover:text-on-surface"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main id="main" className="w-full min-w-0 flex-1 px-md pb-[96px] pt-md md:px-lg md:pb-lg md:pt-lg">
        <div className="mx-auto w-full max-w-[960px]">
          <Outlet />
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
                      "flex min-h-[44px] items-center gap-sm rounded-md px-sm text-[14px] font-medium text-secondary hover:text-on-surface",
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

      <Modal open={adding} title="Add transaction" onClose={closeAdd}>
        {adding && (
          <TransactionForm
            initial={null}
            accounts={accounts.data ?? []}
            onDone={closeAdd}
          />
        )}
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
                    "flex min-h-[56px] flex-col items-center justify-center gap-xs text-[12px] font-medium text-secondary",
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
                    "flex min-h-[56px] flex-col items-center justify-center gap-xs text-[12px] font-medium text-secondary",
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
