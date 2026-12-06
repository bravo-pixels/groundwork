import { useState } from "react";
import { useSearchParams } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELECT_CLASS } from "@/features/actions/actionText";
import type { Action } from "@/lib/schema/actions";
import { CONTACT_KIND_LABELS, CONTACT_KINDS, newContact, type Contact, type ContactKind } from "@/lib/schema/contacts";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { ContactCard } from "./ContactCard";
import { ContactForm, type ContactFields } from "./ContactForm";
import { actionsFor, findContacts } from "./contactList";

interface ContactsListProps {
  adapter: StorageAdapter;
  contacts: Contact[];
  actions: Action[];
}

/**
 * Contacts (docs/margin-objects.md): cards in a grid, by name, with a search
 * across every field and a filter by kind. The search lives in the address,
 * so Back returns to it.
 */
export function ContactsList({ adapter, contacts, actions }: ContactsListProps) {
  const saveContacts = usePlanStore((state) => state.saveContacts);
  const saveStatus = usePlanStore((state) => state.saves.contacts.status);
  const saveError = usePlanStore((state) => state.saves.contacts.error);
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const kind = (params.get("kind") || null) as ContactKind | null;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const shown = findContacts(contacts, search, kind);
  const filtering = search.trim() !== "" || kind !== null;

  function update(next: { q: string; kind: string }) {
    const fresh = new URLSearchParams();
    if (next.q) fresh.set("q", next.q);
    if (next.kind) fresh.set("kind", next.kind);
    setParams(fresh, { replace: true, preventScrollReset: true });
  }

  async function add(fields: ContactFields) {
    const ok = await saveContacts(adapter, [...contacts, newContact(fields.name, fields)]);
    if (ok) setAdding(false);
    return ok;
  }

  async function edit(id: string, fields: ContactFields) {
    const now = new Date().toISOString();
    return saveContacts(adapter, contacts.map((c) => (c.id === id ? { ...c, ...fields, updatedAt: now } : c)));
  }

  async function remove(id: string) {
    const ok = await saveContacts(adapter, contacts.filter((c) => c.id !== id));
    if (!ok) return false;
    // The store takes the contact off actions; their "Who will do it" words stay as written.
    setEditingId(null);
    return true;
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Contacts</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          The people and offices your plan leans on — your conservation district, a forester, the well-test lab, the
          neighbor with the chipper. Name them on an action's "Who will do it".
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your contacts." />
        </div>
      </div>

      {adding ? (
        <section aria-labelledby="new-contact-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
          <h2 id="new-contact-heading" className="heading-2">
            New contact
          </h2>
          <ContactForm submitLabel="Add contact" onSave={add} onCancel={() => setAdding(false)} />
        </section>
      ) : (
        <div>
          <Button type="button" onClick={() => setAdding(true)}>
            Add a contact
          </Button>
        </div>
      )}

      {contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No contacts yet — add the people you work with on your land.</p>
      ) : (
        <section aria-labelledby="contacts-heading" className="flex flex-col gap-4">
          <h2 id="contacts-heading" className="sr-only">
            Your contacts
          </h2>
          <div role="search" className="flex flex-wrap items-end gap-3">
            <div className="grid min-w-48 flex-1 gap-1">
              <label htmlFor="contacts-search" className="text-sm text-foreground">
                Search contacts
              </label>
              <Input
                id="contacts-search"
                type="search"
                value={search}
                placeholder="name, organization, role, phone…"
                onChange={(event) => update({ q: event.target.value, kind: kind ?? "" })}
              />
            </div>
            <div className="grid gap-1">
              <label htmlFor="contacts-kind" className="text-sm text-foreground">
                Kind
              </label>
              <select
                id="contacts-kind"
                className={SELECT_CLASS}
                value={kind ?? ""}
                onChange={(event) => update({ q: search, kind: event.target.value })}
              >
                <option value="">All kinds</option>
                {CONTACT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {CONTACT_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            {filtering && (
              <Button type="button" variant="ghost" onClick={() => update({ q: "", kind: "" })}>
                Clear
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground" role="status">
            {filtering
              ? `${shown.length} of ${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"}`
              : `${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"}`}
          </p>
          {shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No contacts match.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Contacts">
              {shown.map((contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                  actions={actionsFor(contact.id, actions)}
                  editing={editingId === contact.id}
                  onEdit={(editing) => setEditingId(editing ? contact.id : null)}
                  onSave={(fields) => edit(contact.id, fields)}
                  onDelete={() => remove(contact.id)}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
