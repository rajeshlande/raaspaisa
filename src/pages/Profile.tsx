import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../hooks/auth';
import { supabase } from '../lib/supabase';
import { Button, Card, ErrorText, Field, Input, Page } from '../components/ui';

type Status = { kind: 'ok' | 'error'; text: string } | null;

export function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [nameStatus, setNameStatus] = useState<Status>(null);
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const fullName = (user?.user_metadata?.full_name as string | undefined) ?? '';

  async function saveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('full_name')).trim();
    setBusy(true);
    setNameStatus(null);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name } });
    setBusy(false);
    setNameStatus(error ? { kind: 'error', text: error.message } : { kind: 'ok', text: 'Name saved.' });
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = String(f.get('password'));
    if (next !== String(f.get('confirm'))) {
      setPwStatus({ kind: 'error', text: 'The two passwords do not match.' });
      return;
    }
    setBusy(true);
    setPwStatus(null);
    const { error } = await supabase.auth.updateUser({ password: next });
    setBusy(false);
    if (error) {
      setPwStatus({ kind: 'error', text: error.message });
    } else {
      e.currentTarget.reset();
      setPwStatus({ kind: 'ok', text: 'Password changed.' });
    }
  }

  async function onSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <Page title="Profile">
      <Card className="space-y-1">
        <p className="text-sm text-gray-600">Signed in as</p>
        <p className="font-medium break-all">{user?.email}</p>
        {user?.created_at && (
          <p className="text-sm text-gray-600">Member since {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-medium">Name</h2>
        <form onSubmit={saveName} className="grid gap-4">
          <Field label="Display name">
            <Input name="full_name" defaultValue={fullName} maxLength={80} placeholder="Your name" autoComplete="name" />
          </Field>
          {nameStatus && <p role="status" className={nameStatus.kind === 'ok' ? 'text-sm text-green-700' : 'text-sm text-red-700'}>{nameStatus.text}</p>}
          <div><Button type="submit" disabled={busy}>Save name</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 font-medium">Change password</h2>
        <form onSubmit={changePassword} className="grid gap-4">
          <Field label="New password (min 8 characters)">
            <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <Field label="Confirm new password">
            <Input name="confirm" type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <ErrorText error={pwStatus?.kind === 'error' ? new Error(pwStatus.text) : null} />
          {pwStatus?.kind === 'ok' && <p role="status" className="text-sm text-green-700">{pwStatus.text}</p>}
          <div><Button type="submit" disabled={busy}>Change password</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-2 font-medium">Sign out</h2>
        <p className="mb-4 text-sm text-gray-600">You will need to sign in again on this device.</p>
        <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
      </Card>
    </Page>
  );
}
