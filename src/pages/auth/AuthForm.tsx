import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/auth';
import { Button, Card, ErrorText, Field, Input, Skeleton } from '../../components/ui';

/** Where to go after sign-in: the page the user was sent from, if it is a path inside the app. */
function afterLoginPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
}

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    setBusy(false);
    if (error) setError(error);
    else navigate(afterLoginPath(location.state), { replace: true });
  }
  return (
    <AuthShell title="Sign in" footer={<>No account? <Link className="underline" to="/register">Create one</Link></>}>
      <form onSubmit={onSubmit} className="grid gap-4">
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required autoFocus /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
        <ErrorText error={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        <Link className="justify-self-center text-sm text-gray-600 underline hover:text-gray-900" to="/forgot-password">Forgot password?</Link>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const [error, setError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(String(f.get('email')), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) setError(error);
    else setSent(true);
  }
  return (
    <AuthShell title="Reset password" footer={<>Remembered it? <Link className="underline" to="/login">Sign in</Link></>}>
      {sent ? (
        <p role="status" className="text-sm text-gray-900">If an account exists for that email, we have sent a link to reset the password. The link opens a page where you choose a new password. Check your spam folder too.</p>
      ) : (
        <form onSubmit={onSubmit} className="grid gap-4">
          <p className="text-sm text-gray-600">Enter the email you signed up with. We will send a link to choose a new password.</p>
          <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
          <ErrorText error={error} />
          <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password'));
    if (password !== String(f.get('confirm'))) {
      setError(new Error('The two passwords do not match.'));
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error);
    else setDone(true);
  }
  if (loading) {
    return <AuthShell title="Choose a new password" footer={null}><Skeleton className="h-24 w-full" /></AuthShell>;
  }
  if (!user) {
    return (
      <AuthShell title="Link expired" footer={<><Link className="underline" to="/forgot-password">Request a new link</Link> · <Link className="underline" to="/login">Sign in</Link></>}>
        <p className="text-sm text-gray-900">This reset link is invalid or has expired. Reset links work once and expire after a short time.</p>
      </AuthShell>
    );
  }
  if (done) {
    return (
      <AuthShell title="Password updated" footer={null}>
        <p role="status" className="text-sm text-gray-900">Your password has been changed.</p>
        <Button className="mt-4 w-full" onClick={() => navigate('/', { replace: true })}>Continue to the app</Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Choose a new password" footer={null}>
      <form onSubmit={onSubmit} className="grid gap-4">
        <Field label="New password (min 8 characters)"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <Field label="Confirm new password"><Input name="confirm" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <ErrorText error={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</Button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signUp({ email: String(f.get('email')), password: String(f.get('password')) });
    setBusy(false);
    if (error) setError(error);
    else setDone(true);
  }
  return (
    <AuthShell title="Create account" mode="register" footer={<>Have an account? <Link className="underline" to="/login">Sign in</Link></>}>
      {done ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-gray-900">Account created. Check your email to confirm, then sign in.</p>
          <Link to="/login" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800">Go to sign in</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="grid gap-4">
          <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Password (min 8 characters)"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
          <ErrorText error={error} />
          <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
        </form>
      )}
    </AuthShell>
  );
}

/** Login keeps the brand panel on the left. Sign up moves it to the right. On mobile there is no panel. */
function AuthShell({ title, footer, children, mode = 'login' }: { title: string; footer: React.ReactNode; children: React.ReactNode; mode?: 'login' | 'register' }) {
  const panelRight = mode === 'register';
  return (
    <main className="relative min-h-dvh overflow-hidden bg-gray-50 lg:h-dvh">
      <aside
        aria-hidden="true"
        className={`hidden overflow-hidden bg-gray-900 text-white transition-[left] duration-700 ease-in-out motion-reduce:transition-none lg:absolute lg:inset-y-0 lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-12 ${panelRight ? 'lg:left-1/2' : 'lg:left-0'}`}
      >
        <img src="/logo.png" alt="" className="h-10 w-auto brightness-0 invert" />
        <BrandIllustration />
        <div className="space-y-3">
          <p className="text-3xl font-medium tracking-tight">Track every rupee in one place.</p>
          <p className="max-w-md text-sm text-gray-300">Accounts, cards, budgets, lending and investments, kept together in one app.</p>
        </div>
      </aside>

      <div
        className={`flex min-h-dvh flex-col transition-[left] duration-700 ease-in-out motion-reduce:transition-none lg:absolute lg:inset-y-0 lg:min-h-0 lg:w-1/2 ${panelRight ? 'lg:left-0' : 'lg:left-1/2'}`}
      >
        <div className="flex flex-1 items-center justify-center p-4 lg:p-10">
          <div className="w-full max-w-sm space-y-6">
            <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm text-gray-600 hover:text-gray-900">← Back to home</Link>
            <div className="text-center">
              <img src="/logo.png" alt="Raas Paisa" className="mx-auto h-12 w-auto lg:hidden" />
              <h1 className="mt-2 text-2xl font-medium">{title}</h1>
            </div>
            <Card>{children}</Card>
            <p className="text-center text-sm text-gray-600">{footer}</p>
          </div>
        </div>
      </div>
    </main>
  );
}

/** Abstract savings graphic in the app's black, grey and white. Decorative only. */
function BrandIllustration() {
  return (
    <svg viewBox="0 0 420 300" className="w-full max-w-md" aria-hidden="true" focusable="false">
      <rect x="40" y="40" width="250" height="160" rx="18" fill="#ffffff" fillOpacity="0.08" stroke="#ffffff" strokeOpacity="0.25" />
      <rect x="70" y="72" width="90" height="10" rx="5" fill="#ffffff" fillOpacity="0.5" />
      <rect x="70" y="92" width="150" height="8" rx="4" fill="#ffffff" fillOpacity="0.2" />
      <polyline points="70,170 120,146 160,156 210,118 260,128" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="260" cy="128" r="6" fill="#ffffff" />
      <rect x="230" y="176" width="170" height="92" rx="16" fill="#ffffff" />
      <rect x="252" y="198" width="72" height="8" rx="4" fill="#111827" fillOpacity="0.7" />
      <rect x="252" y="216" width="112" height="8" rx="4" fill="#111827" fillOpacity="0.25" />
      <rect x="252" y="234" width="88" height="8" rx="4" fill="#111827" fillOpacity="0.25" />
      <circle cx="330" cy="70" r="26" fill="#ffffff" fillOpacity="0.9" />
      <circle cx="330" cy="70" r="16" fill="none" stroke="#111827" strokeOpacity="0.5" strokeWidth="3" />
      <circle cx="368" cy="104" r="14" fill="#ffffff" fillOpacity="0.55" />
      <circle cx="58" cy="236" r="18" fill="#ffffff" fillOpacity="0.35" />
      <circle cx="96" cy="256" r="10" fill="#ffffff" fillOpacity="0.2" />
    </svg>
  );
}
