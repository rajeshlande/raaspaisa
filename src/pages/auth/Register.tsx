import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "@/hooks/auth";
import { Button, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/utils";
import { AuthFrame } from "./Login";

export function Register() {
  const { session, signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Enter your name.");
    if (!email.includes("@")) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp(email.trim(), password, name.trim());
      if (needsConfirmation) {
        setNotice("Account created. Check your email to confirm it, then log in.");
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(`${errorMessage(err)} Try a different email, or log in if you already have an account.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Create your account">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
        <Field label="Name">
          {(id) => <Input id={id} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Email">
          {(id) => <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        {error && <p role="alert" className="text-[14px] text-on-surface">{error}</p>}
        {notice && <p role="status" className="text-[14px] text-on-surface">{notice}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-md text-[14px] text-secondary">
        Already have an account? <Link className="font-medium text-on-surface underline" to="/login">Log in</Link>
      </p>
    </AuthFrame>
  );
}
