import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/auth";
import { useTheme, type ThemePreference } from "@/hooks/theme";
import { useCategories, useTableWrite, useUpdateProfile } from "@/hooks/data";
import { supabase } from "@/lib/supabase";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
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

      <ProfileCard
        key={profile.data?.display_name ?? "none"}
        id={userId}
        displayName={profile.data?.display_name ?? ""}
        email={session?.user.email ?? ""}
      />
      <CategoriesCard />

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

function CategoriesCard() {
  const { data: categories = [] } = useCategories();
  const write = useTableWrite("categories");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [error, setError] = useState<string | null>(null);

  const system = categories.filter((c) => c.is_system);
  const custom = categories.filter((c) => !c.is_system);

  async function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Enter a category name.");
    if (categories.some((c) => c.kind === kind && c.name.toLowerCase() === name.trim().toLowerCase())) {
      return setError("A category with this name already exists for that type.");
    }
    try {
      await write.mutateAsync({ values: { name: name.trim(), kind } });
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>Categories</h2>
        <p className="text-[14px] text-secondary">Defaults are protected. Add your own for anything specific.</p>
      </div>
      <form onSubmit={onAdd} noValidate className="grid grid-cols-1 gap-sm sm:grid-cols-[1fr_160px_auto] sm:items-end">
        <Field label="New category">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Type">
          {(id) => (
            <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as "income" | "expense")}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </Select>
          )}
        </Field>
        <Button type="submit" disabled={write.isPending}>Add</Button>
      </form>
      {error && <p role="alert" className="text-[14px]">{error}</p>}

      {custom.length > 0 && (
        <ul className="flex flex-col gap-xs">
          {custom.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-sm rounded-md bg-surface-muted px-md py-sm">
              <span className="text-[14px]">{c.name} <span className="text-secondary">· {c.kind}</span></span>
              <Button variant="ghost" size="sm" onClick={() => write.mutate({ id: c.id, remove: true })}>Remove</Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-xs" aria-label="Default categories">
        {system.map((c) => (
          <Badge key={c.id}>{c.name}</Badge>
        ))}
      </div>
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
        {THEME_OPTIONS.map((opt) => {
          const selected = preference === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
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
