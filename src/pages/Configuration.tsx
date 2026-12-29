import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  useAddPaymentMethod, useCategories, useCreateMutation, useDeleteMutation, usePaymentMethods, useUpdateMutation,
  type Category, type PaymentMethod, type TxKind,
} from '../hooks/data';
import { Button, Card, Empty, ErrorText, Field, Input, Page } from '../components/ui';

export function Configuration() {
  return (
    <Page title="Configuration">
      <p className="text-sm text-gray-700">Set up your categories and payment methods. Defaults are added when you sign up, so change them to suit you.</p>
      <CategorySection kind="income" title="Income categories" hint="Where money comes from, for example Salary or Interest." />
      <CategorySection kind="expense" title="Expense categories" hint="What you spend on. These are the categories that budgets use." />
      <PaymentMethodSection />
    </Page>
  );
}

function SectionShell({ title, hint, action, children }: { title: string; hint: string; action: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="text-sm text-gray-600">{hint}</p>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function AddToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <Button variant="ghost" onClick={onToggle}>
      {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
      {open ? 'Cancel' : 'Add'}
    </Button>
  );
}

function CategorySection({ kind, title, hint }: { kind: TxKind; title: string; hint: string }) {
  const categories = useCategories();
  const create = useCreateMutation<Record<string, unknown>>('categories', ['categories']);
  const [open, setOpen] = useState(false);
  const list = (categories.data ?? []).filter((c) => c.kind === kind);

  function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name')).trim();
    if (!name) return;
    create.mutate({ name, kind }, { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } });
  }

  return (
    <SectionShell title={title} hint={hint} action={<AddToggle open={open} onToggle={() => setOpen((o) => !o)} />}>
      {open && (
        <form onSubmit={onAdd} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Name"><Input name="name" required maxLength={60} placeholder={kind === 'income' ? 'Freelance' : 'School fees'} /></Field>
          <Button type="submit" disabled={create.isPending}>Save</Button>
          <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
        </form>
      )}
      {categories.isLoading && <p className="text-sm text-gray-600">Loading…</p>}
      {!categories.isLoading && list.length === 0 && <Empty>No {kind} categories yet.</Empty>}
      <ul className="divide-y divide-gray-100">
        {list.map((c) => <CategoryRow key={c.id} category={c} />)}
      </ul>
    </SectionShell>
  );
}

function CategoryRow({ category }: { category: Category }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const update = useUpdateMutation<Record<string, unknown>>('categories', ['categories']);
  const del = useDeleteMutation('categories', ['categories', 'transactions', 'budgets']);

  function onRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name')).trim();
    if (!name) return;
    update.mutate({ id: category.id, values: { name } }, { onSuccess: () => setEditing(false) });
  }

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={onRename} className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <Field label="Category name"><Input name="name" required maxLength={60} defaultValue={category.name} /></Field>
          <Button type="submit" disabled={update.isPending}>Save</Button>
          <Button variant="ghost" type="button" onClick={() => setEditing(false)}>Cancel</Button>
          <div className="sm:col-span-3"><ErrorText error={update.error} /></div>
        </form>
      </li>
    );
  }

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium">{category.name}</span>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(true)} aria-label={`Rename ${category.name}`}><Pencil size={18} aria-hidden="true" /></Button>
          <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => setConfirming((c) => !c)} aria-label={`Delete ${category.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
        </div>
      </div>
      {confirming && (
        <div role="alert" className="space-y-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <p>Delete “{category.name}”? Its transactions become Uncategorised, and any budget set on it is removed.</p>
          <div className="flex gap-2">
            <Button variant="danger" className="bg-red-700 text-white hover:bg-red-800" onClick={() => del.mutate(category.id)} disabled={del.isPending}>Delete</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Keep</Button>
          </div>
          <ErrorText error={del.error} />
        </div>
      )}
    </li>
  );
}

function PaymentMethodSection() {
  const methods = usePaymentMethods();
  const add = useAddPaymentMethod();
  const del = useDeleteMutation('payment_methods', ['payment_methods', 'transactions']);
  const [open, setOpen] = useState(false);

  function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name')).trim();
    if (!name) return;
    add.mutate(name, { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } });
  }

  return (
    <SectionShell title="Payment methods" hint="How a payment was made, for example UPI or Debit card." action={<AddToggle open={open} onToggle={() => setOpen((o) => !o)} />}>
      {open && (
        <form onSubmit={onAdd} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Name"><Input name="name" required maxLength={60} placeholder="Amazon Pay" /></Field>
          <Button type="submit" disabled={add.isPending}>Save</Button>
          <div className="sm:col-span-2"><ErrorText error={add.error} /></div>
        </form>
      )}
      {methods.isLoading && <p className="text-sm text-gray-600">Loading…</p>}
      {!methods.isLoading && (methods.data ?? []).length === 0 && <Empty>No payment methods yet.</Empty>}
      <ul className="divide-y divide-gray-100">
        {(methods.data ?? []).map((m: PaymentMethod) => (
          <li key={m.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 truncate text-sm font-medium">{m.name}</span>
            <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(m.id)} aria-label={`Delete ${m.name}`} disabled={del.isPending}>
              <Trash2 size={18} aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <ErrorText error={del.error} />
    </SectionShell>
  );
}
