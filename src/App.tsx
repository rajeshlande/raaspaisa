import { Navigate, Route, Routes } from 'react-router';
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

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}

// "/" shows the landing page to signed-out visitors and the dashboard to signed-in users.
function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-dvh bg-white" role="status"><span className="sr-only">Loading…</span></div>;
  if (!user) return <Landing />;
  return <AppShell><Dashboard /></AppShell>;
}

export function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>
      <Route path="/" element={<Home />} />
      <Route path="/transactions" element={<Protected><Transactions /></Protected>} />
      <Route path="/inbox" element={<Protected><Inbox /></Protected>} />
      <Route path="/rewards" element={<Protected><Rewards /></Protected>} />
      <Route path="/subscriptions" element={<Protected><Subscriptions /></Protected>} />
      <Route path="/investments" element={<Protected><Investments /></Protected>} />
      <Route path="/transactions/new" element={<RequireAuth><AddTransaction /></RequireAuth>} />
      <Route path="/accounts" element={<Protected><Accounts /></Protected>} />
      <Route path="/contacts" element={<Protected><Contacts /></Protected>} />
      <Route path="/configuration" element={<Protected><Configuration /></Protected>} />
      <Route path="/budgets" element={<Protected><Budgets /></Protected>} />
      <Route path="/credit-cards" element={<Protected><CreditCards /></Protected>} />
      <Route path="/networth" element={<Protected><Networth /></Protected>} />
      <Route path="/lending" element={<Protected><Lending /></Protected>} />
      <Route path="/reports" element={<Protected><Reports /></Protected>} />
      <Route path="/settings/*" element={<Protected><SettingsPage /></Protected>} />
      <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
