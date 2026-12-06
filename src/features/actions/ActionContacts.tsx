import { useState } from "react";
import { Link } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { Button } from "@/components/ui/button";
import { telHref } from "@/features/contacts/contactList";
import { byName } from "@/lib/schema/contacts";
import { usePlanStore } from "@/stores/plan";
import { SELECT_CLASS } from "./actionText";

interface ActionContactsProps {
  contactIds: string[];
  onChange: (contactIds: string[]) => void;
}

const linkClass = "underline underline-offset-2 hover:text-foreground";

/**
 * The contacts doing an action's work (docs/margin-objects.md, settled
 * answer 4): each with how to reach them, and a picker for more. The words in
 * "Who will do it" stay the user's own. Part of the action's form.
 */
export function ActionContacts({ contactIds, onChange }: ActionContactsProps) {
  const contacts = usePlanStore((state) => state.contacts?.contacts) ?? [];
  const [toAdd, setToAdd] = useState("");
  const chosen = contactIds.flatMap((id) => contacts.filter((contact) => contact.id === id));
  const others = byName(contacts.filter((contact) => !contactIds.includes(contact.id)));

  return (
    <div className="flex flex-col gap-2">
      {chosen.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="Contacts on this action">
          {chosen.map((contact) => {
            const tel = telHref(contact.phone);
            const about = [contact.role, contact.organization].filter(Boolean).join(", ");
            return (
              <li key={contact.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-sm">
                <span>
                  <span className="font-medium text-foreground">{contact.name}</span>
                  {about && <span className="text-muted-foreground"> — {about}</span>}
                  {(contact.phone || contact.email) && (
                    <span className="block text-muted-foreground">
                      {contact.phone && (tel ? <ExternalLink href={tel} className={linkClass}>{contact.phone}</ExternalLink> : contact.phone)}
                      {contact.phone && contact.email && " · "}
                      {contact.email && (
                        <ExternalLink href={`mailto:${contact.email}`} className={linkClass}>
                          {contact.email}
                        </ExternalLink>
                      )}
                    </span>
                  )}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Take ${contact.name} off this action`}
                  onClick={() => onChange(contactIds.filter((id) => id !== contact.id))}
                >
                  Take off
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Keep the people you work with on{" "}
          <Link to="/contacts" className="text-foreground underline underline-offset-2">
            Contacts
          </Link>
          , and name them here.
        </p>
      ) : (
        others.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="action-add-contact" className="text-sm text-foreground">
              Add a contact
            </label>
            <select id="action-add-contact" className={SELECT_CLASS} value={toAdd} onChange={(event) => setToAdd(event.target.value)}>
              <option value="">Choose…</option>
              {others.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name}
                  {contact.organization ? ` (${contact.organization})` : ""}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!toAdd}
              onClick={() => {
                onChange([...contactIds, toAdd]);
                setToAdd("");
              }}
            >
              Add
            </Button>
          </div>
        )
      )}
    </div>
  );
}
