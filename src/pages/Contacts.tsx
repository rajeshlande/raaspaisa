import { useState, type FormEvent } from "react";
import { Button, Card, EmptyState, Field, Input, LoadingBlock, Modal, Textarea } from "@/components/ui";
import { useContacts, useTableWrite } from "@/hooks/data";
import { errorMessage } from "@/lib/utils";
import type { Contact } from "@/lib/types";

export function Contacts() {
  const { data: contacts, isLoading, error } = useContacts();
  const [editing, setEditing] = useState<Contact | "new" | null>(null);

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex items-center justify-between gap-md">
        <div>
          <h1>Contacts</h1>
          <p className="text-[14px] text-secondary">People you lend to or borrow from.</p>
        </div>
        <Button onClick={() => setEditing("new")}>Add contact</Button>
      </header>

      {isLoading && <LoadingBlock label="Loading contacts" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}
      {contacts && contacts.length === 0 && (
        <EmptyState
          title="No contacts yet"
          body="Add a friend or family member once, then attach loans to them in Lending."
          action={<Button onClick={() => setEditing("new")}>Add your first contact</Button>}
        />
      )}
      {contacts && contacts.length > 0 && (
        <ul className="flex flex-col gap-sm">
          {contacts.map((c) => (
            <li key={c.id}>
              <Card className="flex items-center justify-between gap-md">
                <div className="min-w-0">
                  <p className="font-medium">{c.name}</p>
                  <p className="truncate text-[14px] text-secondary">{[c.phone, c.note].filter(Boolean).join(" · ") || "No details"}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setEditing(c)}>Edit</Button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} title={editing === "new" || !editing ? "Add contact" : "Edit contact"} onClose={() => setEditing(null)}>
        {editing !== null && <ContactForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function ContactForm({ initial, onDone }: { initial: Contact | null; onDone: () => void }) {
  const write = useTableWrite("contacts");
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter a name for this contact.");
    setError(null);
    try {
      await write.mutateAsync({
        id: initial?.id,
        values: { name: name.trim(), phone: phone.trim() || null, note: note.trim() || null },
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!initial) return;
    if (!window.confirm(`Delete ${initial.name}? This only works if they have no loans.`)) return;
    try {
      await write.mutateAsync({ id: initial.id, remove: true });
      onDone();
    } catch (err) {
      setError(`Couldn't delete this contact. ${errorMessage(err)} Remove their loans first.`);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
      <Field label="Name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Phone (optional)">{(id) => <Input id={id} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
      <Field label="Note (optional)">{(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-[14px]">{error}</p>}
      <div className="flex items-center justify-between gap-sm pt-sm">
        {initial ? (
          <Button type="button" variant="ghost" onClick={onDelete}>Delete</Button>
        ) : <span />}
        <Button type="submit" disabled={write.isPending}>{write.isPending ? "Saving…" : "Save contact"}</Button>
      </div>
    </form>
  );
}
