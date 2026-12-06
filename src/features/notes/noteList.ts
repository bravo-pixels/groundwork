import type { FieldNote } from "@/lib/schema/notes";
import { newestNotesFirst } from "@/lib/schema/notes";
import type { Place } from "@/lib/schema/photo";
import { matchesWords } from "@/lib/search";

/**
 * Whether a note's text has every word of the search, in any order,
 * ignoring case and accents (docs/field-notes.md, Decision 5). An empty
 * search matches everything.
 */
export function matchesSearch(note: FieldNote, search: string): boolean {
  return matchesWords(note.text, search);
}

/** The notes matching the search and, if one is chosen, naming the place — newest first. */
export function findNotes(notes: FieldNote[], search: string, at: Place | null): FieldNote[] {
  return newestNotesFirst(notes).filter(
    (note) => matchesSearch(note, search) && (at === null || note.places.includes(at)),
  );
}

/** The notes naming a place, newest first. */
export function notesAt(notes: FieldNote[], at: Place): FieldNote[] {
  return findNotes(notes, "", at);
}

export interface NoteYear {
  /** "2026", or "Date not known". */
  heading: string;
  notes: FieldNote[];
}

/** Notes newest first, under their year. */
export function notesByYear(notes: FieldNote[]): NoteYear[] {
  const groups: NoteYear[] = [];
  for (const note of newestNotesFirst(notes)) {
    const heading = note.date ? String(note.date.year) : "Date not known";
    const last = groups[groups.length - 1];
    if (last?.heading === heading) last.notes.push(note);
    else groups.push({ heading, notes: [note] });
  }
  return groups;
}

/** The notes dated in a year, newest first. */
export function notesInYear(notes: FieldNote[], year: number): FieldNote[] {
  return newestNotesFirst(notes).filter((note) => note.date?.year === year);
}
