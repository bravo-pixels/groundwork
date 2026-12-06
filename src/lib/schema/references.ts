import { z } from "zod";

/**
 * References — `properties/<id>/references.json` (docs/margin-objects.md):
 * the user's own links, and their changes to the program's links. The
 * program's own text is never edited; a change is kept here, keyed by the
 * link it changes, and stops applying if a release changes that link itself.
 */

/**
 * Where a reference belongs on References: `plan` (Your plan),
 * `assessment:<guideline>`, or `general`.
 */
export const ReferenceSectionSchema = z.string().regex(/^(plan|general|assessment:[a-z]+)$/);
export type ReferenceSection = z.infer<typeof ReferenceSectionSchema>;

export const ReferenceSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  section: ReferenceSectionSchema,
  title: z.string().min(1),
  /** `null` for something with no address, like a book. */
  url: z.url().nullable(),
  source: z.string(),
  note: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Reference = z.infer<typeof ReferenceSchema>;

/**
 * A change to one of the program's links. `of` names the link: its original
 * URL for a guideline's or EM 9335's link, or `bibliography:<id>` for a
 * Resources entry (some have no URL). `null` fields keep the program's own.
 */
export const ProgramLinkChangeSchema = z.object({
  of: z.string().min(1),
  url: z.url().nullable(),
  title: z.string().min(1).nullable(),
  retired: z.boolean(),
  updatedAt: z.iso.datetime(),
});
export type ProgramLinkChange = z.infer<typeof ProgramLinkChangeSchema>;

export const ReferencesSchema = z.object({
  schemaVersion: z.literal(1),
  references: z.array(ReferenceSchema).refine((refs) => new Set(refs.map((r) => r.id)).size === refs.length, {
    message: "Reference ids must be unique.",
  }),
  programLinks: z.array(ProgramLinkChangeSchema).refine((c) => new Set(c.map((x) => x.of)).size === c.length, {
    message: "One change per program link.",
  }),
  updatedAt: z.iso.datetime(),
});
export type References = z.infer<typeof ReferencesSchema>;

export function emptyReferences(): References {
  return { schemaVersion: 1, references: [], programLinks: [], updatedAt: new Date().toISOString() };
}

export function newReference(title: string, fields: Partial<Reference> = {}): Reference {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), section: "general", title, url: null, source: "", note: "", createdAt: now, updatedAt: now, ...fields };
}

/** The key for a Resources entry's change. */
export function bibliographyKey(id: string): string {
  return `bibliography:${id}`;
}
