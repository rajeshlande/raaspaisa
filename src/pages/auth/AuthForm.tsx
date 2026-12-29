import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { supabase } from '../../lib/supabase';
import { Button, Card, ErrorText, Field, Input } from '../../components/ui';

export function Login() {
  const navigate = useNavigate();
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
    else navigate('/', { replace: true });
  }
  return (
    <AuthShell title="Sign in" footer={<>No account? <Link className="underline" to="/register">Create one</Link></>}>
      <form onSubmit={onSubmit} className="grid gap-4">
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
        <ErrorText error={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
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
        <p className="text-sm text-gray-700">Account created. Check your email to confirm, then sign in.</p>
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

function AuthShell({ title, footer, children }: { title: string; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-gray-50 p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center"><img src="/logo.png" alt="Raas Paisa" className="mx-auto h-12 w-auto dark:invert" /><h1 className="mt-2 text-2xl font-semibold">{title}</h1></div>
        <Card>{children}</Card>
        <p className="text-center text-sm text-gray-600">{footer}</p>
      </div>
    </main>
  );
}
