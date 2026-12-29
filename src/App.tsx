import { createBrowserRouter } from "react-router";
import { AppShell, RequireAuth } from "@/components/layout/AppShell";
import { Login } from "@/pages/auth/Login";
import { Register } from "@/pages/auth/Register";
import { NotFound } from "@/pages/NotFound";

/**
 * Route table. Everything except auth pages sits behind RequireAuth. Pages load
 * on first visit (route lazy), so recharts and other page code stay out of the first bundle.
 */
export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, lazy: async () => ({ Component: (await import("@/pages/Dashboard")).Dashboard }) },
      { path: "transactions", lazy: async () => ({ Component: (await import("@/pages/Transactions")).Transactions }) },
      { path: "transactions/new", lazy: async () => ({ Component: (await import("@/pages/AddTransaction")).AddTransaction }) },
      { path: "accounts", lazy: async () => ({ Component: (await import("@/pages/Accounts")).Accounts }) },
      { path: "networth", lazy: async () => ({ Component: (await import("@/pages/Networth")).Networth }) },
      { path: "cards", lazy: async () => ({ Component: (await import("@/pages/CreditCards")).CreditCards }) },
      { path: "lending", lazy: async () => ({ Component: (await import("@/pages/Lending")).Lending }) },
      { path: "contacts", lazy: async () => ({ Component: (await import("@/pages/Contacts")).Contacts }) },
      { path: "budgets", lazy: async () => ({ Component: (await import("@/pages/Budgets")).Budgets }) },
      { path: "reports", lazy: async () => ({ Component: (await import("@/pages/Reports")).Reports }) },
      { path: "settings", lazy: async () => ({ Component: (await import("@/pages/Settings")).Settings }) },
      { path: "settings/config", lazy: async () => ({ Component: (await import("@/pages/settings/Configuration")).Configuration }) },
    ],
  },
  { path: "*", element: <NotFound /> },
]);
