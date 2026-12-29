import { createBrowserRouter } from "react-router";
import { AppShell, RequireAuth } from "@/components/layout/AppShell";
import { Login } from "@/pages/auth/Login";
import { Register } from "@/pages/auth/Register";
import { Dashboard } from "@/pages/Dashboard";
import { Transactions } from "@/pages/Transactions";
import { Accounts } from "@/pages/Accounts";
import { Networth } from "@/pages/Networth";
import { CreditCards } from "@/pages/CreditCards";
import { Lending } from "@/pages/Lending";
import { Contacts } from "@/pages/Contacts";
import { Settings } from "@/pages/Settings";
import { Configuration } from "@/pages/settings/Configuration";
import { AddTransaction } from "@/pages/AddTransaction";
import { Budgets } from "@/pages/Budgets";
import { Reports } from "@/pages/Reports";
import { NotFound } from "@/pages/NotFound";

/** Route table. Everything except auth pages sits behind RequireAuth. */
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
      { index: true, element: <Dashboard /> },
      { path: "transactions", element: <Transactions /> },
      { path: "transactions/new", element: <AddTransaction /> },
      { path: "accounts", element: <Accounts /> },
      { path: "networth", element: <Networth /> },
      { path: "cards", element: <CreditCards /> },
      { path: "lending", element: <Lending /> },
      { path: "contacts", element: <Contacts /> },
      { path: "budgets", element: <Budgets /> },
      { path: "reports", element: <Reports /> },
      { path: "settings", element: <Settings /> },
      { path: "settings/config", element: <Configuration /> },
    ],
  },
  { path: "*", element: <NotFound /> },
]);
