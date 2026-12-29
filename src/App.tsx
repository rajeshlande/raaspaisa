import { Navigate, Route, Routes } from 'react-router';
import { RequireAuth } from './components/RequireAuth';
import { AppShell } from './components/AppShell';
import { Login, Register } from './pages/auth/AuthForm';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { AddTransaction } from './pages/AddTransaction';
import { Accounts } from './pages/Accounts';
import { Contacts } from './pages/Contacts';
import { Configuration } from './pages/Configuration';
import { Placeholder } from './pages/Placeholder';
import { NotFound } from './pages/NotFound';

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/transactions" element={<Protected><Transactions /></Protected>} />
      <Route path="/transactions/new" element={<RequireAuth><AddTransaction /></RequireAuth>} />
      <Route path="/accounts" element={<Protected><Accounts /></Protected>} />
      <Route path="/contacts" element={<Protected><Contacts /></Protected>} />
      <Route path="/configuration" element={<Protected><Configuration /></Protected>} />
      <Route path="/budgets" element={<Protected><Placeholder title="Budgets" note="Monthly budgets per category are coming next." /></Protected>} />
      <Route path="/credit-cards" element={<Protected><Placeholder title="Credit cards" note="Limits, billing and due dates, and utilisation are coming next." /></Protected>} />
      <Route path="/networth" element={<Protected><Placeholder title="Net worth" note="Net worth across accounts, with a trend, is coming next." /></Protected>} />
      <Route path="/lending" element={<Protected><Placeholder title="Lending / Borrowing" note="Loans to and from your contacts, with repayments, are coming next." /></Protected>} />
      <Route path="/reports" element={<Protected><Placeholder title="Reports" note="Income and spending reports are coming next." /></Protected>} />
      <Route path="/settings" element={<Protected><Placeholder title="Settings" note="Theme and preferences are coming next." /></Protected>} />
      <Route path="/profile" element={<Protected><Placeholder title="Profile" note="Your profile details are coming next." /></Protected>} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
