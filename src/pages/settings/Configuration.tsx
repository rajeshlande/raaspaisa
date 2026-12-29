import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import {
  useCategories,
  useHiddenItems,
  usePaymentMethods,
  useSetHidden,
  useTableWrite,
} from "@/hooks/data";
import type { Category, HideableType, PaymentMethod } from "@/lib/types";
import { Badge, Button, Card, Field, Input, Select } from "@/components/ui";
import { errorMessage } from "@/lib/utils";

/**
 * Manage the categories and payment methods offered in transaction pickers.
 * Built-in (system) items cannot be edited or deleted. A user can hide them,
 * which only affects their own pickers. Their own items can be added and removed.
 */
export function Configuration() {
  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-col gap-xs">
        <Link to="/settings" className="inline-flex min-h-[44px] items-center gap-xs text-[14px] font-medium text-secondary hover:text-on-surface">
          <ChevronLeft size={20} aria-hidden="true" /> Settings
        </Link>
        <h1>Categories and payment methods</h1>
        <p className="text-[14px] text-secondary">
          Choose what appears in transaction pickers. Hiding a built-in item only affects your account. Nothing is deleted.
        </p>
      </header>

      <CategorySection kind="expense" title="Expense categories" />
      <CategorySection kind="income" title="Income categories" />
      <PaymentMethodSection />
    </div>
  );
}

function HideToggle({ type, id, hidden }: { type: HideableType; id: string; hidden: boolean }) {
  const setHidden = useSetHidden();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-xs">
      <Button
        variant="ghost"
        size="sm"
        disabled={setHidden.isPending}
        aria-label={`${hidden ? "Show" : "Hide"} ${id}`}
        onClick={async () => {
          setError(null);
          try {
            await setHidden.mutateAsync({ type, id, hide: !hidden });
          } catch (err) {
            setError(errorMessage(err));
          }
        }}
      >
        {hidden ? "Show" : "Hide"}
      </Button>
      {error && <span role="alert" className="text-[12px]">{error}</span>}
    </div>
  );
}

function CategorySection({ kind, title }: { kind: "income" | "expense"; title: string }) {
  const categories = useCategories();
  const hidden = useHiddenItems();
  const write = useTableWrite("categories");
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => (categories.data ?? []).filter((c) => c.kind === kind), [categories.data, kind]);
  const roots = rows.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => rows.filter((c) => c.parent_id === id);
  const hiddenIds = useMemo(
    () => new Set((hidden.data ?? []).filter((h) => h.item_type === "category").map((h) => h.item_id)),
    [hidden.data],
  );
  const customCount = rows.filter((c) => !c.is_system).length;

  async function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const clean = name.trim();
    if (!clean) return setError("Enter a category name.");
    if (rows.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      return setError("A category with this name already exists for this type.");
    }
    try {
      await write.mutateAsync({ values: { name: clean, kind, parent_id: parentId || null } });
      setName("");
      setParentId("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function onDelete(c: Category) {
    const kids = childrenOf(c.id);
    if (kids.length > 0 && !window.confirm(`Delete "${c.name}" and its ${kids.length} subcategor${kids.length === 1 ? "y" : "ies"}?`)) {
      return;
    }
    write.mutate({ id: c.id, remove: true });
  }

  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>{title}</h2>
        <p className="text-[14px] text-secondary">
          {roots.length} top-level · {customCount} yours. Add a subcategory by choosing a parent.
        </p>
      </div>

      <form onSubmit={onAdd} noValidate className="grid grid-cols-1 gap-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Add your own">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tuition for kids" />}</Field>
        <Field label="Under (optional)" hint="Leave as Top level for a new category.">
          {(id) => (
            <Select id={id} value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">Top level</option>
              {roots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          )}
        </Field>
        <Button type="submit" disabled={write.isPending}>Add</Button>
      </form>
      {error && <p role="alert" className="text-[14px]">{error}</p>}

      <ul className="flex flex-col gap-sm" aria-label={`${title} list`}>
        {roots.map((c) => {
          const isHidden = hiddenIds.has(c.id);
          const kids = childrenOf(c.id);
          return (
            <li key={c.id} className="flex flex-col gap-xs">
              <ItemRow label={c.name} muted={isHidden} badge={isHidden ? "Hidden" : c.is_system ? undefined : "Yours"}>
                {c.is_system ? (
                  <HideToggle type="category" id={c.id} hidden={isHidden} />
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => onDelete(c)}>Delete</Button>
                )}
              </ItemRow>
              {kids.length > 0 && (
                <ul className="ml-md flex flex-col gap-xs border-l border-border-subtle pl-sm" aria-label={`Subcategories of ${c.name}`}>
                  {kids.map((k) => (
                    <ItemRow key={k.id} label={`↳ ${k.name}`} muted={isHidden}>
                      <Button variant="ghost" size="sm" onClick={() => onDelete(k)}>Delete</Button>
                    </ItemRow>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function PaymentMethodSection() {
  const methods = usePaymentMethods();
  const hidden = useHiddenItems();
  const write = useTableWrite("payment_methods");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const all: PaymentMethod[] = methods.data ?? [];
  const hiddenIds = useMemo(
    () => new Set((hidden.data ?? []).filter((h) => h.item_type === "payment_method").map((h) => h.item_id)),
    [hidden.data],
  );
  const system = all.filter((m) => m.is_system);
  const custom = all.filter((m) => !m.is_system);

  async function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const clean = name.trim();
    if (!clean) return setError("Enter a payment method name.");
    if (all.some((m) => m.name.toLowerCase() === clean.toLowerCase())) {
      return setError("A payment method with this name already exists.");
    }
    try {
      await write.mutateAsync({ values: { name: clean, is_system: false } });
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>Payment methods</h2>
        <p className="text-[14px] text-secondary">
          How money moved: UPI apps, cards, bank channels, cash. Add a wallet or bank you use that is not listed.
        </p>
      </div>

      <form onSubmit={onAdd} noValidate className="grid grid-cols-1 gap-sm sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="Add your own">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jupiter Pocket" />}</Field>
        <Button type="submit" disabled={write.isPending}>Add</Button>
      </form>
      {error && <p role="alert" className="text-[14px]">{error}</p>}

      {custom.length > 0 && (
        <ul className="flex flex-col gap-xs" aria-label="Your payment methods">
          {custom.map((m) => (
            <ItemRow key={m.id} label={m.name}>
              <Button variant="ghost" size="sm" onClick={() => write.mutate({ id: m.id, remove: true })}>Delete</Button>
            </ItemRow>
          ))}
        </ul>
      )}

      <ul className="flex flex-col gap-xs" aria-label="Built-in payment methods">
        {system.map((m) => {
          const isHidden = hiddenIds.has(m.id);
          return (
            <ItemRow key={m.id} label={m.name} muted={isHidden} badge={isHidden ? "Hidden" : undefined}>
              <HideToggle type="payment_method" id={m.id} hidden={isHidden} />
            </ItemRow>
          );
        })}
      </ul>
    </Card>
  );
}

function ItemRow({
  label,
  muted,
  badge,
  children,
}: {
  label: string;
  muted?: boolean;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-sm rounded-md bg-surface-muted px-md py-sm">
      <span className={"flex min-w-0 items-center gap-sm text-[14px] " + (muted ? "text-secondary" : "")}>
        <span className="truncate">{label}</span>
        {badge && <Badge>{badge}</Badge>}
      </span>
      {children}
    </li>
  );
}
