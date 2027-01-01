import { useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronRight, CornerDownRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  useAddPaymentMethod, useCategories, useCreateMutation, useDeleteMutation, usePaymentMethods, useUpdateMutation,
  type Category, type CategoryBucket, type PaymentMethod, type TxKind,
} from '../hooks/data';
import { Card, ChipGroup, Empty, ErrorText, Field, Input, Page, ListSkeleton } from '../components/ui';
import { Button } from '../components/shadcn/button';
import { Badge } from '../components/shadcn/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/shadcn/table';
import { BUCKETS } from '../lib/buckets';
import { CategoryCombobox, type CategoryOption } from '../components/CategoryCombobox';
import { PaymentMarks } from '../components/PaymentMarks';

const BUCKET_CHOICES = [{ value: '' as const, label: 'None' }, ...BUCKETS.map((b) => ({ value: b.value, label: b.short }))];

export function Configuration() {
  return (
    <Page title="Configuration">
      <p className="text-sm text-gray-900">Set up your categories and payment methods. Each category can have subcategories, one level deep. Defaults are added when you sign up.</p>
      <CategorySection kind="income" title="Income categories" hint="Where money comes from, for example Salary or Interest." />
      <CategorySection kind="expense" title="Expense categories" hint="What you spend on. Budgets are set on these, and a main category's budget includes its subcategories." />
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

function AddToggle({ open, onToggle, label = 'Add' }: { open: boolean; onToggle: () => void; label?: string }) {
  return (
    <Button variant="ghost" className="min-h-11" onClick={onToggle}>
      {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
      {open ? 'Cancel' : label}
    </Button>
  );
}

function CategorySection({ kind, title, hint }: { kind: TxKind; title: string; hint: string }) {
  const categories = useCategories();
  const create = useCreateMutation<Record<string, unknown>>('categories', ['categories']);
  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState<string>(''); // '' means a main category
  const [name, setName] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({}); // groups start closed
  const [bucket, setBucket] = useState<CategoryBucket | ''>('');

  const all = (categories.data ?? []).filter((c) => c.kind === kind);
  const mains = all.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => all.filter((c) => c.parent_id === id);
  const parentOptions = useMemo<CategoryOption[]>(() => [
    { id: '', label: 'Main category', search: 'main category' },
    ...mains.map((m) => ({ id: m.id, label: m.name, search: m.name.toLowerCase() })),
  ], [mains]);
  const trimmedName = name.trim();
  // The database allows one name per kind, so check before saving.
  const duplicate = trimmedName !== '' && all.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase());
  const parentName = parentId ? mains.find((m) => m.id === parentId)?.name ?? '' : '';

  function openFor(parent: string) {
    setParentId(parent);
    setName('');
    setBucket('');
    setOpen(true);
    if (parent) setExpanded((e) => ({ ...e, [parent]: true }));
  }

  function toggleGroup(id: string) {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  }

  // Main categories that have subcategories can be opened together.
  const groupIds = mains.filter((m) => childrenOf(m.id).length > 0).map((m) => m.id);
  const openCount = groupIds.filter((id) => expanded[id]).length;
  const allOpen = groupIds.length > 0 && openCount === groupIds.length;
  function setAllGroups(open: boolean) {
    setExpanded((e) => {
      const next = { ...e };
      for (const id of groupIds) next[id] = open;
      return next;
    });
  }

  function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!trimmedName || duplicate) return;
    create.mutate(
      { name: trimmedName, kind, parent_id: parentId || null, bucket: kind === 'expense' && !parentId ? bucket || null : null },
      {
        onSuccess: () => {
          if (parentId) setExpanded((e) => ({ ...e, [parentId]: true })); // show the new subcategory
          setOpen(false); setName(''); setParentId(''); setBucket('');
        },
      },
    );
  }

  return (
    <SectionShell
      title={title}
      hint={hint}
      action={<AddToggle open={open} onToggle={() => (open ? setOpen(false) : openFor(''))} label="Add category" />}
    >
      {open && (
        <form onSubmit={onAdd} className="grid gap-4">
          <p className="text-sm text-gray-600">
            {parentId ? <>Adding a subcategory under <span className="font-medium text-gray-900">{parentName}</span>.</> : 'Adding a main category.'}
          </p>
          <CategoryCombobox label="Goes under" options={parentOptions} value={parentId} onChange={setParentId} />
          {kind === 'expense' && !parentId && (
            <ChipGroup
              label="Bucket (main category)"
              options={BUCKET_CHOICES}
              value={bucket}
              onChange={setBucket}
            />
          )}
          {kind === 'expense' && parentId && (
            <p className="text-sm text-gray-600">Subcategories use their main category's bucket.</p>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label="Name">
              <Input name="name" required maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'income' ? 'Freelance' : 'Vegetables'} aria-invalid={duplicate || undefined} />
            </Field>
            <Button type="submit" className="min-h-11 bg-gray-900 text-white hover:bg-gray-800" disabled={create.isPending || !trimmedName || duplicate}>{create.isPending ? 'Saving…' : 'Save'}</Button>
          </div>
          {duplicate && <p role="alert" className="text-sm text-red-700">A {kind} category named “{trimmedName}” already exists.</p>}
          <ErrorText error={create.error} />
        </form>
      )}
      {categories.isLoading && <ListSkeleton rows={3} label="Loading categories" />}
      <ErrorText error={categories.error} />
      {!categories.isLoading && mains.length === 0 && <Empty>No {kind} categories yet.</Empty>}
      {mains.length > 0 && (
        <div className="space-y-2">
          {groupIds.length > 0 && (
            <div className="flex items-center justify-between gap-3 text-sm text-gray-600">
              <span>{openCount} of {groupIds.length} open</span>
              <Button variant="ghost" className="min-h-11 px-3 text-sm" onClick={() => setAllGroups(!allOpen)}>{allOpen ? 'Collapse all' : 'Expand all'}</Button>
            </div>
          )}
                  <Table>
            <caption className="sr-only">{title}</caption>
            <TableHeader className="text-xs text-gray-600">
              <TableRow>
                <TableHead scope="col" className="py-2 pr-2 font-medium">Category</TableHead>
                <TableHead scope="col" className="hidden py-2 pr-2 font-medium sm:table-cell">Bucket</TableHead>
                <TableHead scope="col" className="py-2 text-right font-medium"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            {mains.map((m) => {
              const subs = childrenOf(m.id);
              const isOpen = !!expanded[m.id] && subs.length > 0;
              return (
                <TableBody key={m.id} id={`${kind}-group-${m.id}`} className="border-t border-gray-100">
                  <CategoryRow
                    category={m}
                    canAddChild
                    onAddChild={() => openFor(m.id)}
                    parents={mains}
                    subCount={subs.length}
                    expanded={isOpen}
                    onToggle={subs.length > 0 ? () => toggleGroup(m.id) : undefined}
                  />
                  {isOpen && subs.map((c) => (
                    <CategoryRow key={c.id} category={c} canAddChild={false} parents={mains} indent />
                  ))}
                </TableBody>
              );
            })}
          </Table>
        </div>
      )}
    </SectionShell>
  );
}

function CategoryRow({ category, canAddChild, onAddChild, parents, indent = false, subCount = 0, expanded = false, onToggle }: {
  category: Category; canAddChild: boolean; onAddChild?: () => void; parents: Category[]; indent?: boolean;
  subCount?: number; expanded?: boolean; onToggle?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [name, setName] = useState(category.name);
  const [parent, setParent] = useState<string>(category.parent_id ?? '');
  const [bucket, setBucket] = useState<CategoryBucket | ''>(category.bucket ?? '');
  const update = useUpdateMutation<Record<string, unknown>>('categories', ['categories']);
  const del = useDeleteMutation('categories', ['categories', 'transactions', 'budgets']);
  const hasChildren = !category.parent_id && parents.some((p) => p.parent_id === category.id);

  function onRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    update.mutate(
      { id: category.id, values: { name: trimmed, parent_id: parent || null, bucket: category.kind === 'expense' && !parent ? bucket || null : null } },
      { onSuccess: () => setEditing(false) },
    );
  }

  if (editing) {
    const choices = parents.filter((p) => p.id !== category.id);
    return (
      <TableRow>
        <TableCell colSpan={3} className="py-3">
        <form onSubmit={onRename} className="grid gap-3">
          <Field label="Category name"><Input name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          {category.kind === 'expense' && !parent && (
            <ChipGroup label="Bucket (main category)" options={BUCKET_CHOICES} value={bucket} onChange={setBucket} />
          )}
          {!hasChildren && (
            <ChipGroup
              label="Goes under"
              options={[{ value: '', label: 'Main category' }, ...choices.map((m) => ({ value: m.id, label: m.name }))]}
              value={parent}
              onChange={setParent}
            />
          )}
          {hasChildren && <p className="text-sm text-gray-600">This category has subcategories, so it stays a main category.</p>}
          <div className="flex gap-2"><Button type="submit" className="min-h-11 bg-gray-900 text-white hover:bg-gray-800" disabled={update.isPending}>Save</Button><Button variant="ghost" className="min-h-11" type="button" onClick={() => setEditing(false)}>Cancel</Button></div>
          <ErrorText error={update.error} />
        </form>
        </TableCell>
      </TableRow>
    );
  }

  const bucket_ = category.parent_id ? parents.find((p) => p.id === category.parent_id)?.bucket : category.bucket;
  const bucketTag = bucket_ ? <Badge variant="outline">{BUCKETS.find((x) => x.value === bucket_)?.short}</Badge> : null;

  return (
    <>
      <TableRow>
        <TableCell className={`whitespace-normal py-3 pr-2 align-top ${indent ? 'pl-6' : ''}`}>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
            {onToggle ? (
              <Button
                variant="ghost"
                className="-ml-2 min-h-11 min-w-11 px-2"
                onClick={onToggle}
                aria-expanded={expanded}
                aria-controls={`${category.kind}-group-${category.parent_id ?? category.id}`}
                aria-label={`${expanded ? 'Hide' : 'Show'} subcategories of ${category.name}`}
              >
                {expanded ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
              </Button>
            ) : (
              !indent && <span aria-hidden="true" className="-ml-2 block size-11 shrink-0" />
            )}
            {indent && <CornerDownRight size={16} aria-hidden="true" className="shrink-0 text-gray-500" />}
            <span className="min-w-0 break-words">{category.name}</span>
            {subCount > 0 && <Badge variant="secondary">{subCount} sub</Badge>}
            {/* Phones have no Bucket column, so the tag sits under the name. */}
            <span className="sm:hidden">{bucketTag}</span>
          </div>
        </TableCell>
        <TableCell className="hidden py-3 pr-2 align-top sm:table-cell">{bucketTag}</TableCell>
        <TableCell className="py-3 align-top">
          <div className="flex shrink-0 justify-end gap-1">
            {canAddChild && onAddChild && (
              <Button variant="ghost" className="min-h-11 px-2 text-sm" onClick={onAddChild} aria-label={`Add subcategory under ${category.name}`}>+ Sub</Button>
            )}
            <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(true)} aria-label={`Edit ${category.name}`}><Pencil size={18} aria-hidden="true" /></Button>
            <Button variant="destructive" className="min-h-11 min-w-11 px-2" onClick={() => setConfirming((c) => !c)} aria-label={`Delete ${category.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
          </div>
        </TableCell>
      </TableRow>
      {confirming && (
        <TableRow>
          <TableCell colSpan={3} className="pb-3">
            <div role="alert" className="space-y-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
              <p>
                Delete “{category.name}”?{hasChildren ? ' Its subcategories are deleted too.' : ''} Its transactions become Uncategorised, and any budget on it is removed.
              </p>
              <div className="flex gap-2">
                <Button variant="destructive" className="min-h-11" onClick={() => del.mutate(category.id)} disabled={del.isPending}>Delete</Button>
                <Button variant="ghost" className="min-h-11" onClick={() => setConfirming(false)}>Keep</Button>
              </div>
              <ErrorText error={del.error} />
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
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
          <Button type="submit" className="min-h-11 bg-gray-900 text-white hover:bg-gray-800" disabled={add.isPending}>Save</Button>
          <div className="sm:col-span-2"><ErrorText error={add.error} /></div>
        </form>
      )}
      {methods.isLoading && <ListSkeleton rows={2} label="Loading payment methods" />}
      {!methods.isLoading && (methods.data ?? []).length === 0 && <Empty>No payment methods yet.</Empty>}
      <ul className="divide-y divide-gray-100">
        {(methods.data ?? []).map((m: PaymentMethod) => (
          <li key={m.id} className="flex items-center justify-between gap-3 py-3">
            <span className="flex min-w-0 items-center gap-2">
              <PaymentMarks name={m.name} />
              <span className="min-w-0 truncate text-sm font-medium">{m.name}</span>
            </span>
            <Button variant="destructive" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(m.id)} aria-label={`Delete ${m.name}`} disabled={del.isPending}>
              <Trash2 size={18} aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <ErrorText error={del.error} />
    </SectionShell>
  );
}
