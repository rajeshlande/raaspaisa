import { useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useContacts, useCreateMutation, useDeleteMutation, type Relation } from '../hooks/data';
import { Button, Card, Empty, ErrorText, Field, Input, Page, Select } from '../components/ui';

const RELATIONS: [Relation, string][] = [['family', 'Family'], ['friend', 'Friend'], ['colleague', 'Colleague'], ['other', 'Other']];

export function Contacts() {
  const contacts = useContacts();
  const create = useCreateMutation<Record<string, unknown>>('contacts', ['contacts']);
  const del = useDeleteMutation('contacts', ['contacts']);
  const [open, setOpen] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      { name: String(f.get('name')), phone: String(f.get('phone') || '') || null, relation: String(f.get('relation')) },
      { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page title="Contacts" action={<Button onClick={() => setOpen((o) => !o)}>{open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{open ? "Cancel" : "Add contact"}</Button>}>
      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} /></Field>
            <Field label="Phone"><Input name="phone" type="tel" inputMode="tel" maxLength={20} placeholder="Optional" /></Field>
            <Field label="Relation"><Select name="relation" defaultValue="family">{RELATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save contact</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}
      {contacts.data?.length === 0 && !open && <Empty>No contacts yet. Add family and friends you lend to or borrow from.</Empty>}
      <ul className="grid gap-3">
        {contacts.data?.map((c) => (
          <li key={c.id}>
            <Card className="flex items-center justify-between gap-3">
              <div><p className="font-medium">{c.name}</p><p className="text-sm text-gray-600">{RELATIONS.find(([v]) => v === c.relation)?.[1] ?? 'Other'}{c.phone ? ` · ${c.phone}` : ''}</p></div>
              <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(c.id)} aria-label={`Delete `}><Trash2 size={18} aria-hidden="true" /></Button>
            </Card>
          </li>
        ))}
      </ul>
    </Page>
  );
}
