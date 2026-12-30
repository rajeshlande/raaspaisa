import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { MotionConfig } from 'motion/react';
import { RequireAuth } from './components/RequireAuth';
import { useAuth } from './hooks/auth';
import { Landing } from './pages/Landing';
import { Inbox } from './pages/Inbox';
import { Rewards } from './pages/Rewards';
import { Subscriptions } from './pages/Subscriptions';
import { Investments } from './pages/Investments';
import { AppShell } from './components/AppShell';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/auth/AuthForm';
import { AuthLayout } from './pages/auth/AuthLayout';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { AddTransaction } from './pages/AddTransaction';
import { Accounts } from './pages/Accounts';
import { Contacts } from './pages/Contacts';
import { Configuration } from './pages/Configuration';
import { Reports } from './pages/Reports';
import { Lending } from './pages/Lending';
import { Networth } from './pages/Networth';
import { CreditCards } from './pages/CreditCards';
import { Budgets } from './pages/Budgets';
import { SettingsPage } from './pages/settings/SettingsPage';
import { NotFound } from './pages/NotFound';

/** Signed-in screens share one shell, so the sidebar and tabs stay mounted between pages. Signed-out "/" shows the landing page. */
function ShellLayout() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (pathname === '/' && !loading && !user) return <Landing />;
  return (
    <RequireAuth>
      <AppShell>
        <Outlet />
      </AppShell>
    </RequireAuth>
  );
}

export function App() {
  // One reduced-motion setting for every animated screen: motion is removed for users who ask for it.
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>
        <Route element={<ShellLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/investments" element={<Investments />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/configuration" element={<Configuration />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/credit-cards" element={<CreditCards />} />
          <Route path="/networth" element={<Networth />} />
          <Route path="/lending" element={<Lending />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings/*" element={<SettingsPage />} />
        </Route>
        <Route path="/transactions/new" element={<RequireAuth><AddTransaction /></RequireAuth>} />
        <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MotionConfig>
  );
}
