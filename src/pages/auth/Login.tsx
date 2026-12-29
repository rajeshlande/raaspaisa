import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/hooks/auth";
import { Button, Card, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/utils";

/** Shared frame for the login and register screens. */
export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center gap-lg p-md">
      <div className="flex items-center gap-sm">
        <span aria-hidden="true" className="flex h-[32px] w-[32px] items-center justify-center rounded-md bg-primary text-[16px] font-medium text-on-primary">₹</span>
        <span className="text-[16px] font-medium">Raas Paisa</span>
      </div>
      <Card>
        <h1 className="mb-md">{title}</h1>
        {children}
      </Card>
    </main>
  );
}

export function Login() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(`${errorMessage(err)} Check your email and password, then try again.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Log in">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
        <Field label="Email">
          {(id) => (
            <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field label="Password">
          {(id) => (
            <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        {error && <p role="alert" className="text-[14px] text-on-surface">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
      </form>
      <p className="mt-md text-[14px] text-secondary">
        New to Raas Paisa? <Link className="font-medium text-on-surface underline" to="/register">Create an account</Link>
      </p>
    </AuthFrame>
  );
}
