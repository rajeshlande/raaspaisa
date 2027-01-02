import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { MotionConfig } from 'motion/react';
import { RequireAuth } from './components/RequireAuth';
import { useAuth } from './hooks/auth';
import { AppShell } from './components/AppShell';
import { ListSkeleton } from './components/ui';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/auth/AuthForm';
import { AuthLayout } from './pages/auth/AuthLayout';
import { Dashboard } from './pages/Dashboard';
import { NotFound } from './pages/NotFound';

// The landing page is for signed-out visitors. Signed-in users never download it.
const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })));
// Screens other than the dashboard load on first visit, so the first page view ships less JavaScript.
const Inbox = lazy(() => import('./pages/Inbox').then((m) => ({ default: m.Inbox })));
const Rewards = lazy(() => import('./pages/Rewards').then((m) => ({ default: m.Rewards })));
const Subscriptions = lazy(() => import('./pages/Subscriptions').then((m) => ({ default: m.Subscriptions })));
const Investments = lazy(() => import('./pages/Investments').then((m) => ({ default: m.Investments })));
const Transactions = lazy(() => import('./pages/Transactions').then((m) => ({ default: m.Transactions })));
const AddTransaction = lazy(() => import('./pages/AddTransaction').then((m) => ({ default: m.AddTransaction })));
const Accounts = lazy(() => import('./pages/Accounts').then((m) => ({ default: m.Accounts })));
const Contacts = lazy(() => import('./pages/Contacts').then((m) => ({ default: m.Contacts })));
const Configuration = lazy(() => import('./pages/Configuration').then((m) => ({ default: m.Configuration })));
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })));
const Lending = lazy(() => import('./pages/Lending').then((m) => ({ default: m.Lending })));
const Networth = lazy(() => import('./pages/Networth').then((m) => ({ default: m.Networth })));
const CreditCards = lazy(() => import('./pages/CreditCards').then((m) => ({ default: m.CreditCards })));
const Statements = lazy(() => import('./pages/Statements').then((m) => ({ default: m.Statements })));
const Budgets = lazy(() => import('./pages/Budgets').then((m) => ({ default: m.Budgets })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

/** Shown while a screen's code loads. Matches the shape of a list screen. */
function ScreenFallback() {
  return (
    <div className="mx-auto w-full max-w-[1600px] p-4 md:p-8" role="status">
      <span className="sr-only">Loading…</span>
      <ListSkeleton rows={4} />
    </div>
  );
}

/** Signed-in screens share one shell, so the sidebar and tabs stay mounted between pages. Signed-out "/" shows the landing page. */
function ShellLayout() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (pathname === '/' && !loading && !user) {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-white" role="status"><span className="sr-only">Loading…</span></div>}>
        <Landing />
      </Suspense>
    );
  }
  return (
    <RequireAuth>
      <AppShell>
        <Suspense fallback={<ScreenFallback />}>
          <Outlet />
        </Suspense>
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
          <Route path="/statements" element={<Statements />} />
          <Route path="/networth" element={<Networth />} />
          <Route path="/lending" element={<Lending />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings/*" element={<SettingsPage />} />
        </Route>
        <Route path="/transactions/new" element={<RequireAuth><Suspense fallback={<ScreenFallback />}><AddTransaction /></Suspense></RequireAuth>} />
        <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MotionConfig>
  );
}
