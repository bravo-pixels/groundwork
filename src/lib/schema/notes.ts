import { z } from "zod";
import { PlaceSchema } from "./photo";
import { PlanDateSchema, planDateSortKey } from "./planDate";

/**
 * Field notes — `properties/<id>/notes.json` (docs/field-notes.md): dated
 * observations on the land not tied to a project. EM 9335: "keep notes in a
 * dedicated journal". The template has no page for it; an app addition.
 * Kept newest first, so the file reads as a journal from the top.
 */
export const FieldNoteSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  date: PlanDateSchema.nullable(),
  /** What you saw — plain text with line breaks. */
  text: z.string(),
  /**
   * Where: the photo places vocabulary — `zone:<id>`, `point:<id>`,
   * `assessment:<guideline>`, `description`. Never `action:<id>`: a
   * project's observations go in its monitoring log (Decision 4).
   */
  places: z.array(PlaceSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type FieldNote = z.infer<typeof FieldNoteSchema>;

export const NotesSchema = z.object({
  schemaVersion: z.literal(1),
  notes: z.array(FieldNoteSchema).refine((notes) => new Set(notes.map((n) => n.id)).size === notes.length, {
    message: "Note ids must be unique.",
  }),
  updatedAt: z.iso.datetime(),
});
export type Notes = z.infer<typeof NotesSchema>;

export function emptyNotes(): Notes {
  return { schemaVersion: 1, notes: [], updatedAt: new Date().toISOString() };
}

export function newNote(fields: Partial<FieldNote> = {}): FieldNote {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), date: null, text: "", places: [], createdAt: now, updatedAt: now, ...fields };
}

/** Newest first by date; undated notes last, most recently written first. */
export function newestNotesFirst(notes: FieldNote[]): FieldNote[] {
  return [...notes].sort((a, b) => {
    const keyA = a.date ? planDateSortKey(a.date) : "";
    const keyB = b.date ? planDateSortKey(b.date) : "";
    if (keyA !== keyB) return keyA < keyB ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });
}
