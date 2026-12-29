import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/auth";
import { useTheme, type ThemePreference } from "@/hooks/theme";
import { usePrivacy } from "@/hooks/privacy";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { useUpdateProfile } from "@/hooks/data";
import { supabase } from "@/lib/supabase";
import { Button, Card, Field, Input } from "@/components/ui";
import { errorMessage } from "@/lib/utils";

export function Settings() {
  const { session, signOut } = useAuth();
  const userId = session?.user.id ?? "";
  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
      if (error) throw new Error(error.message);
      return data as { id: string; display_name: string | null; currency: string };
    },
  });

  return (
    <div className="flex flex-col gap-lg">
      <header>
        <h1>Settings</h1>
        <p className="text-[14px] text-secondary">Profile, categories, and your session.</p>
      </header>

      <AppearanceCard />

      <PrivacyCard />

      <ProfileCard
        key={profile.data?.display_name ?? "none"}
        id={userId}
        displayName={profile.data?.display_name ?? ""}
        email={session?.user.email ?? ""}
      />
      <Card className="flex flex-col gap-sm">
        <h2>Categories and payment methods</h2>
        <p className="text-[14px] text-secondary">Income and expense categories, plus the UPI, card, and bank methods you use. Add your own or hide built-in ones.</p>
        <div>
          <Link to="/settings/config" className="inline-flex min-h-[44px] items-center gap-xs rounded-md bg-surface-muted px-md text-[14px] font-medium text-on-surface">
            Manage categories and payment methods <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </Card>

      <Card className="flex flex-col gap-sm">
        <h2>Session</h2>
        <p className="text-[14px] text-secondary">Signing out clears this device's session.</p>
        <div>
          <Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </Card>
    </div>
  );
}

function ProfileCard({ id, displayName, email }: { id: string; displayName: string; email: string }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(displayName);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    if (!name.trim()) return setMessage("Enter a display name.");
    try {
      await update.mutateAsync({ id, display_name: name.trim() });
      setMessage("Profile saved.");
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  return (
    <Card>
      <h2 className="mb-md">Profile</h2>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
        <Field label="Display name">{(fid) => <Input id={fid} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <p className="text-[14px] text-secondary">Email: {email}</p>
        <p className="text-[14px] text-secondary">Currency: INR (₹) — multi-currency is not in v1.</p>
        {message && <p role="status" className="text-[14px]">{message}</p>}
        <div><Button type="submit" disabled={update.isPending}>Save profile</Button></div>
      </form>
    </Card>
  );
}

function PrivacyCard() {
  const { hidden, setHidden } = usePrivacy();
  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>Privacy</h2>
        <p className="text-[14px] text-secondary">
          Hide money amounts across the app, for example when someone is looking at your screen. Saved on this device.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={hidden}
        onClick={() => setHidden(!hidden)}
        className="flex min-h-[44px] items-center justify-between gap-md rounded-md bg-surface-muted px-md text-left text-[14px] font-medium"
      >
        <span>Hide values</span>
        <span
          aria-hidden="true"
          className={
            "relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full transition-colors [transition-duration:var(--duration-enter)] " +
            (hidden ? "bg-tertiary" : "bg-field-border")
          }
        >
          <span
            className={
              "inline-block h-[18px] w-[18px] rounded-full bg-surface transition-transform [transition-duration:var(--duration-enter)] " +
              (hidden ? "translate-x-[22px]" : "translate-x-[3px]")
            }
          />
        </span>
      </button>
      <p className="text-[12px] text-secondary">
        Amounts show as ₹•••••• in lists, cards, and charts. CSV exports still contain the real numbers.
      </p>
    </Card>
  );
}

const THEME_OPTIONS: { value: ThemePreference; label: string; hint: string }[] = [
  { value: "system", label: "System", hint: "Follow my device" },
  { value: "light", label: "Light", hint: "Always light" },
  { value: "dark", label: "Dark", hint: "Always dark" },
];

function AppearanceCard() {
  const { preference, setPreference } = useTheme();
  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>Appearance</h2>
        <p className="text-[14px] text-secondary">Choose light or dark. This is saved on this device.</p>
      </div>
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-1 gap-sm sm:grid-cols-3">
        {THEME_OPTIONS.map((opt, idx) => {
          const selected = preference === opt.value;
          return (
            <button
              key={opt.value}
              id={`theme-${opt.value}`}
              type="button"
              role="radio"
              aria-checked={selected}
              // Roving tab stop: one Tab stop for the group, arrows move the selection (WAI-ARIA radio pattern).
              tabIndex={selected ? 0 : -1}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (step === 0) return;
                e.preventDefault();
                const next = THEME_OPTIONS[(idx + step + THEME_OPTIONS.length) % THEME_OPTIONS.length];
                setPreference(next.value);
                document.getElementById(`theme-${next.value}`)?.focus();
              }}
              onClick={() => setPreference(opt.value)}
              className={
                "flex min-h-[44px] flex-col items-start gap-xs rounded-md px-md py-sm text-left transition-colors " +
                (selected
                  ? "bg-surface-muted text-on-surface ring-1 ring-inset ring-border-subtle"
                  : "bg-surface text-secondary hover:text-on-surface")
              }
            >
              <span className="text-[14px] font-medium">{opt.label}</span>
              <span className="text-[12px] text-secondary">{opt.hint}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
