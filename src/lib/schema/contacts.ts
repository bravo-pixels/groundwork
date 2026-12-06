import { z } from "zod";

/**
 * Contacts — `properties/<id>/contacts.json` (docs/margin-objects.md): the
 * people and offices the plan leans on. Kept sorted by name. Actions name
 * them through `contactIds`.
 */

export const CONTACT_KINDS = ["agency", "professional", "neighbor", "family", "other"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

export const CONTACT_KIND_LABELS: Record<ContactKind, string> = {
  agency: "Agency or program",
  professional: "Professional or contractor",
  neighbor: "Neighbor",
  family: "Family",
  other: "Other",
};

export const ContactSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().min(1),
  organization: z.string(),
  role: z.string(),
  kind: z.enum(CONTACT_KINDS).nullable(),
  phone: z.string(),
  email: z.string(),
  /** Plain text, more than one line. */
  address: z.string(),
  website: z.string(),
  /** Plain text. */
  notes: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const ContactsSchema = z.object({
  schemaVersion: z.literal(1),
  contacts: z.array(ContactSchema).refine((contacts) => new Set(contacts.map((c) => c.id)).size === contacts.length, {
    message: "Contact ids must be unique.",
  }),
  updatedAt: z.iso.datetime(),
});
export type Contacts = z.infer<typeof ContactsSchema>;

export function emptyContacts(): Contacts {
  return { schemaVersion: 1, contacts: [], updatedAt: new Date().toISOString() };
}

export function newContact(name: string, fields: Partial<Contact> = {}): Contact {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    organization: "",
    role: "",
    kind: null,
    phone: "",
    email: "",
    address: "",
    website: "",
    notes: "",
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

/** By name, A–Z, ignoring case and accents (Decision C2). */
export function byName(contacts: Contact[]): Contact[] {
  return [...contacts].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}
