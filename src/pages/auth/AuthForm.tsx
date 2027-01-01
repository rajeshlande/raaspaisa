import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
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
    <AuthShell title="Create account" footer={<>Have an account? <Link className="underline" to="/login">Sign in</Link></>}>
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

/** The card column for each auth page. The shared AuthLayout provides the brand panel and the frame. */
function AuthShell({ title, footer, children }: { title: string; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-sm space-y-6"
    >
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm text-gray-600 hover:text-gray-900">← Back to home</Link>
      <div className="text-center">
        <img src="/icon-512.png" alt="Raas Paisa" className="mx-auto size-12 rounded-xl lg:hidden" />
        <h1 className="mt-2 text-2xl font-medium">{title}</h1>
      </div>
      <Card>{children}</Card>
      <p className="text-center text-sm text-gray-600">{footer}</p>
    </motion.div>
  );
}
