import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../hooks/auth';
import { supabase } from '../../lib/supabase';
import { Button, Card, ErrorText, Field, Input } from '../../components/ui';

type Status = { kind: 'ok' | 'error'; text: string } | null;

export function ProfileSection() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [nameStatus, setNameStatus] = useState<Status>(null);
  const [pwStatus, setPwStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const fullName = (user?.user_metadata?.full_name as string | undefined) ?? '';
  const verified = Boolean(user?.email_confirmed_at);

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
      setChanging(false);
      setPwStatus({ kind: 'ok', text: 'Password changed.' });
    }
  }

  async function onSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <section aria-labelledby="about-heading" className="space-y-3">
        <div>
          <h2 id="about-heading" className="font-medium">Profile</h2>
          <p className="text-sm text-gray-600">Your name and the email you sign in with.</p>
        </div>
        <Card className="p-0">
          <form onSubmit={saveName} className="space-y-3 p-4 sm:p-5">
            <div>
              <p className="text-sm font-medium">Full name</p>
              <p className="text-sm text-gray-600">Shown in the sidebar.</p>
            </div>
            <Field label="Full name">
              <Input name="full_name" defaultValue={fullName} maxLength={80} placeholder="Your name" autoComplete="name" />
            </Field>
            {nameStatus && <p role="status" className={nameStatus.kind === 'ok' ? 'text-sm text-green-700' : 'text-sm text-red-700'}>{nameStatus.text}</p>}
            <div><Button type="submit" disabled={busy}>Save name</Button></div>
          </form>
          <div className="space-y-3 border-t border-gray-200 p-4 sm:p-5">
            <div>
              <p className="text-sm font-medium">Email</p>
              <p className="text-sm text-gray-600">Used to sign in and for account messages.</p>
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm">
              <span className="min-w-0 truncate">{user?.email ?? 'No email'}</span>
              {verified && <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Verified</span>}
            </div>
          </div>
          {user?.created_at && (
            <p className="border-t border-gray-200 p-4 text-sm text-gray-600 sm:px-5">
              Member since {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
        </Card>
      </section>

      <section aria-labelledby="signin-heading" className="space-y-3">
        <div>
          <h2 id="signin-heading" className="font-medium">Sign-in</h2>
          <p className="text-sm text-gray-600">Keep your account yours.</p>
        </div>
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <p className="text-sm font-medium">Password</p>
              <p className="text-sm text-gray-600">Use at least 8 characters.</p>
            </div>
            <Button variant="ghost" aria-expanded={changing} aria-controls="change-password-form" onClick={() => { setChanging((c) => !c); setPwStatus(null); }}>
              {changing ? 'Cancel' : 'Change password'}
            </Button>
          </div>
          {changing && (
            <form id="change-password-form" onSubmit={changePassword} className="grid gap-4 border-t border-gray-200 p-4 sm:p-5">
              <Field label="New password (min 8 characters)">
                <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
              </Field>
              <Field label="Confirm new password">
                <Input name="confirm" type="password" autoComplete="new-password" minLength={8} required />
              </Field>
              <ErrorText error={pwStatus?.kind === 'error' ? new Error(pwStatus.text) : null} />
              <div><Button type="submit" disabled={busy}>Save new password</Button></div>
            </form>
          )}
          {!changing && pwStatus?.kind === 'ok' && (
            <p role="status" className="border-t border-gray-200 p-4 text-sm text-green-700 sm:px-5">{pwStatus.text}</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="signout-heading" className="space-y-3">
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="signout-heading" className="font-medium">Sign out</h2>
            <p className="text-sm text-gray-600">You will need to sign in again on this device.</p>
          </div>
          <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
        </Card>
      </section>
    </>
  );
}
