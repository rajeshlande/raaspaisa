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
              const detailId = `${kind}-detail-${m.id}`;
              return (
                <TableBody key={m.id} className="border-t border-gray-100">
                  <CategoryRow
                    category={m}
                    parents={mains}
                    onAddChild={() => openFor(m.id)}
                    subCount={subs.length}
                    expanded={isOpen}
                    detailId={subs.length > 0 ? detailId : undefined}
                    onToggle={subs.length > 0 ? () => toggleGroup(m.id) : undefined}
                  />
                  {subs.length > 0 && (
                    // Closed detail rows stay in the page but are hidden and inert, so keyboard and screen readers skip them.
                    <TableRow id={detailId} hidden={!isOpen} inert={!isOpen} className="hover:bg-transparent">
                      <TableCell colSpan={3} className="whitespace-normal bg-muted/40 px-4 py-1">
                        <ul className="divide-y divide-gray-200">
                          {subs.map((c) => <SubItem key={c.id} category={c} parents={mains} />)}
                        </ul>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              );
            })}
          </Table>
        </div>
      )}
    </SectionShell>
  );
}

/** Shared state and actions for one category: rename, move, delete. Used by main rows and subcategory items. */
function useCategoryActions(category: Category, parents: Category[]) {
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

  return { editing, setEditing, confirming, setConfirming, name, setName, parent, setParent, bucket, setBucket, update, del, hasChildren, onRename };
}

type CategoryActions = ReturnType<typeof useCategoryActions>;

/** The bucket a category belongs to: a subcategory uses its main category's bucket. */
function bucketOf(category: Category, parents: Category[]): CategoryBucket | null {
  return (category.parent_id ? parents.find((p) => p.id === category.parent_id)?.bucket : category.bucket) ?? null;
}

function BucketBadge({ category, parents }: { category: Category; parents: Category[] }) {
  const b = bucketOf(category, parents);
  return b ? <Badge variant="outline">{BUCKETS.find((x) => x.value === b)?.short}</Badge> : null;
}

function CategoryEditForm({ category, parents, a }: { category: Category; parents: Category[]; a: CategoryActions }) {
  const choices = parents.filter((p) => p.id !== category.id);
  return (
    <form onSubmit={a.onRename} className="grid gap-3">
      <Field label="Category name"><Input name="name" required maxLength={60} value={a.name} onChange={(e) => a.setName(e.target.value)} /></Field>
      {category.kind === 'expense' && !a.parent && (
        <ChipGroup label="Bucket (main category)" options={BUCKET_CHOICES} value={a.bucket} onChange={a.setBucket} />
      )}
      {!a.hasChildren && (
        <ChipGroup
          label="Goes under"
          options={[{ value: '', label: 'Main category' }, ...choices.map((m) => ({ value: m.id, label: m.name }))]}
          value={a.parent}
          onChange={a.setParent}
        />
      )}
      {a.hasChildren && <p className="text-sm text-gray-600">This category has subcategories, so it stays a main category.</p>}
      <div className="flex gap-2">
        <Button type="submit" className="min-h-11 bg-gray-900 text-white hover:bg-gray-800" disabled={a.update.isPending}>Save</Button>
        <Button variant="ghost" className="min-h-11" type="button" onClick={() => a.setEditing(false)}>Cancel</Button>
      </div>
      <ErrorText error={a.update.error} />
    </form>
  );
}

function DeleteConfirm({ category, a }: { category: Category; a: CategoryActions }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
      <p>
        Delete “{category.name}”?{a.hasChildren ? ' Its subcategories are deleted too.' : ''} Its transactions become Uncategorised, and any budget on it is removed.
      </p>
      <div className="flex gap-2">
        <Button variant="destructive" className="min-h-11" onClick={() => a.del.mutate(category.id)} disabled={a.del.isPending}>Delete</Button>
        <Button variant="ghost" className="min-h-11" onClick={() => a.setConfirming(false)}>Keep</Button>
      </div>
      <ErrorText error={a.del.error} />
    </div>
  );
}

/** A main category row in the table. Its subcategories open in the detail row beneath it. */
function CategoryRow({ category, parents, subCount, expanded, detailId, onToggle, onAddChild }: {
  category: Category; parents: Category[]; subCount: number; expanded: boolean; detailId?: string;
  onToggle?: () => void; onAddChild: () => void;
}) {
  const a = useCategoryActions(category, parents);

  if (a.editing) {
    return (
      <TableRow>
        <TableCell colSpan={3} className="whitespace-normal py-3">
          <CategoryEditForm category={category} parents={parents} a={a} />
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      <TableRow>
        <TableCell className="whitespace-normal py-3 pl-0 pr-0 align-top">
          <div className="flex min-w-0 items-center gap-x-1 text-sm font-medium">
            {onToggle ? (
              <Button
                variant="ghost"
                className="-ml-2 min-h-11 min-w-11 px-2"
                onClick={onToggle}
                aria-expanded={expanded}
                aria-controls={detailId}
                aria-label={`${expanded ? 'Hide' : 'Show'} subcategories of ${category.name}`}
              >
                {expanded ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
              </Button>
            ) : (
              <span aria-hidden="true" className="-ml-2 block size-11 shrink-0" />
            )}
            <span className="min-w-0 break-words">{category.name}</span>
            {subCount > 0 && <Badge variant="secondary" className="hidden sm:inline-flex">{subCount} sub</Badge>}
          </div>
          {/* Phones have no Bucket column, so the subcategory count and bucket sit on a line under the name. */}
          {(subCount > 0 || bucketOf(category, parents)) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 pl-9 sm:hidden">
              {subCount > 0 && <Badge variant="secondary">{subCount} sub</Badge>}
              <BucketBadge category={category} parents={parents} />
            </div>
          )}
        </TableCell>
        <TableCell className="hidden py-3 pr-2 align-top sm:table-cell"><BucketBadge category={category} parents={parents} /></TableCell>
        <TableCell className="py-3 pl-1 pr-0 align-top">
          <div className="flex shrink-0 justify-end gap-0 sm:gap-1">
            <Button variant="ghost" className="min-h-11 min-w-11 px-2 text-sm" onClick={onAddChild} aria-label={`Add subcategory under ${category.name}`}>
              <Plus size={18} aria-hidden="true" className="sm:hidden" />
              <span className="hidden sm:inline">+ Sub</span>
            </Button>
            <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => a.setEditing(true)} aria-label={`Edit ${category.name}`}><Pencil size={18} aria-hidden="true" /></Button>
            <Button variant="destructive" className="min-h-11 min-w-11 px-2" onClick={() => a.setConfirming((c) => !c)} aria-label={`Delete ${category.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
          </div>
        </TableCell>
      </TableRow>
      {a.confirming && (
        <TableRow>
          <TableCell colSpan={3} className="whitespace-normal pb-3">
            <DeleteConfirm category={category} a={a} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

/** One subcategory inside a main category's detail row. */
function SubItem({ category, parents }: { category: Category; parents: Category[] }) {
  const a = useCategoryActions(category, parents);

  if (a.editing) {
    return (
      <li className="py-3">
        <CategoryEditForm category={category} parents={parents} a={a} />
      </li>
    );
  }

  return (
    <li className="py-2">
      {/* The buttons stay on the first line. The name wraps, and the bucket tag sits under it. */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2 pt-2 text-sm">
          <CornerDownRight size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gray-500" />
          <div className="min-w-0">
            <span className="break-words">{category.name}</span>
            <div className="mt-1"><BucketBadge category={category} parents={parents} /></div>
          </div>
        </div>
        <div className="flex shrink-0 gap-0 sm:gap-1">
          <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => a.setEditing(true)} aria-label={`Edit ${category.name}`}><Pencil size={18} aria-hidden="true" /></Button>
          <Button variant="destructive" className="min-h-11 min-w-11 px-2" onClick={() => a.setConfirming((c) => !c)} aria-label={`Delete ${category.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
        </div>
      </div>
      {a.confirming && <div className="pt-2"><DeleteConfirm category={category} a={a} /></div>}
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
