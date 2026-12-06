import { useState } from "react";
import { Link } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { Button } from "@/components/ui/button";
import type { Action } from "@/lib/schema/actions";
import { CONTACT_KIND_LABELS, type Contact } from "@/lib/schema/contacts";
import { ContactForm, type ContactFields } from "./ContactForm";
import { telHref, websiteHref } from "./contactList";

interface ContactCardProps {
  contact: Contact;
  /** The actions this contact is on. */
  actions: Action[];
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onSave: (fields: ContactFields) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** One contact as a card — or, while editing, its form. */
export function ContactCard({ contact, actions, editing, onEdit, onSave, onDelete }: ContactCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (editing) {
    return (
      <li className="rounded-lg border border-border bg-card p-3 text-card-foreground sm:col-span-2 lg:col-span-3">
        <ContactForm
          contact={contact}
          submitLabel="Save contact"
          onSave={async (fields) => {
            const ok = await onSave(fields);
            if (ok) onEdit(false);
            return ok;
          }}
          onCancel={() => onEdit(false)}
          extra={
            confirmingDelete ? (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                Delete {contact.name}?
                <Button type="button" variant="destructive" size="sm" onClick={() => void onDelete()}>
                  Yes, delete
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setConfirmingDelete(true)}>
                Delete contact
              </Button>
            )
          }
        />
      </li>
    );
  }

  const tel = telHref(contact.phone);
  const site = websiteHref(contact.website);
  const roleLine = [contact.role, contact.organization].filter(Boolean).join(", ");
  return (
    <li className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-3 text-sm text-card-foreground">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium text-foreground">{contact.name}</p>
          {roleLine && <p className="text-muted-foreground">{roleLine}</p>}
        </div>
        <Button type="button" variant="ghost" size="sm" aria-label={`Edit ${contact.name}`} onClick={() => onEdit(true)}>
          Edit
        </Button>
      </div>
      {contact.kind && <p className="text-xs text-muted-foreground">{CONTACT_KIND_LABELS[contact.kind]}</p>}
      {(contact.phone || contact.email || site) && (
        <ul className="flex flex-col gap-0.5 text-muted-foreground">
          {contact.phone && (
            <li className="tabular-nums">{tel ? <ExternalLink href={tel} className={linkClass}>{contact.phone}</ExternalLink> : contact.phone}</li>
          )}
          {contact.email && (
            <li className="break-all">
              <ExternalLink href={`mailto:${contact.email}`} className={linkClass}>
                {contact.email}
              </ExternalLink>
            </li>
          )}
          {site && (
            <li className="break-all">
              <ExternalLink href={site} className={linkClass}>
                {contact.website}
              </ExternalLink>
            </li>
          )}
        </ul>
      )}
      {contact.address && <p className="whitespace-pre-line text-muted-foreground">{contact.address}</p>}
      {contact.notes && <p className="line-clamp-3 whitespace-pre-line text-foreground">{contact.notes}</p>}
      {actions.length > 0 && (
        <p className="text-xs text-muted-foreground">
          On:{" "}
          {actions.map((action, index) => (
            <span key={action.id}>
              {index > 0 && "; "}
              <Link to={`/actions/${action.id}`} className={linkClass}>
                {action.title}
              </Link>
            </span>
          ))}
        </p>
      )}
    </li>
  );
}
