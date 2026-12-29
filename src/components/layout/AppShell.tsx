import { NavLink, Navigate, Outlet, useLocation } from "react-router";
import type { ReactNode } from "react";
import {
  ArrowLeftRight,
  CreditCard,
  Home,
  HandCoins,
  Landmark,
  LineChart,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/auth";
import { cn } from "@/lib/utils";
import { LoadingBlock } from "@/components/ui";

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

// Bottom tab bar on mobile shows the five most-used destinations.
const MOBILE_NAV = NAV.filter((n) =>
  ["/", "/transactions", "/cards", "/lending", "/accounts"].includes(n.to),
);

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

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-[100] border-t border-border-subtle bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto flex max-w-[560px] justify-around">
          {MOBILE_NAV.map((item) => (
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
