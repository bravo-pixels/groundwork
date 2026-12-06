import type { Action } from "@/lib/schema/actions";
import { byName, CONTACT_KIND_LABELS, type Contact, type ContactKind } from "@/lib/schema/contacts";
import { matchesWords } from "@/lib/search";

/** Everything a contact search looks at. */
function contactText(contact: Contact): string {
  return [
    contact.name,
    contact.organization,
    contact.role,
    contact.kind ? CONTACT_KIND_LABELS[contact.kind] : "",
    contact.phone,
    // "5415550100" finds "541-555-0100" too.
    contact.phone.replace(/\D/g, ""),
    contact.email,
    contact.address,
    contact.website,
    contact.notes,
  ].join(" ");
}

/** The contacts matching every word searched, and the kind if one is chosen — by name. */
export function findContacts(contacts: Contact[], search: string, kind: ContactKind | null): Contact[] {
  return byName(contacts).filter(
    (contact) => matchesWords(contactText(contact), search) && (kind === null || contact.kind === kind),
  );
}

/** The actions naming a contact, in plan order. */
export function actionsFor(contactId: string, actions: Action[]): Action[] {
  return actions.filter((action) => action.contactIds.includes(contactId));
}

/** The contacts an action names that still exist, in the order chosen. */
export function contactsOf(action: Pick<Action, "contactIds">, contacts: Contact[]): Contact[] {
  return action.contactIds.flatMap((id) => contacts.filter((contact) => contact.id === id));
}

/** A `tel:` link for a phone number as typed, keeping a leading + and the digits; `null` if there are none. */
export function telHref(phone: string): string | null {
  const digits = phone.replace(/(?!^\+)[^\d]/g, "");
  return /\d/.test(digits) ? `tel:${digits}` : null;
}

/** An `https:` link for a website as typed ("swcd.net" → "https://swcd.net"); `null` if blank. */
export function websiteHref(website: string): string | null {
  const trimmed = website.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
