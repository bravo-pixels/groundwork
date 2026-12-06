import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELECT_CLASS } from "@/features/actions/actionText";
import type { PlaceContext } from "@/features/photos/photoList";
import { newNote, type FieldNote } from "@/lib/schema/notes";
import type { Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { NoteCard } from "./NoteCard";
import { NoteForm } from "./NoteForm";
import { findNotes, notesByYear } from "./noteList";
import { notePlaceChoices } from "./notePlaces";

interface FieldNotesProps {
  adapter: StorageAdapter;
  notes: FieldNote[];
  context: PlaceContext;
}

/**
 * Field notes (docs/field-notes.md): dated observations not tied to a
 * project — EM 9335's "dedicated journal". Add a note at the top; below,
 * search and filter the notes, newest first under their years.
 */
export function FieldNotes({ adapter, notes, context }: FieldNotesProps) {
  const saveNotes = usePlanStore((state) => state.saveNotes);
  const saveStatus = usePlanStore((state) => state.saves.notes.status);
  const saveError = usePlanStore((state) => state.saves.notes.error);
  // The search, place and the note linked to live in the address, so Back from a place link returns
  // to the same list — and a note elsewhere can link straight here (`/notes?note=<id>`).
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const at = params.get("at") ?? "";
  const linked = params.get("note");
  const [editingId, setEditingId] = useState<string | null>(null);

  const setSearch = (q: string) => update({ q, at, note: "" });
  const setAt = (place: string) => update({ q: search, at: place, note: "" });
  function update(next: { q: string; at: string; note: string }) {
    const fresh = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) if (value) fresh.set(key, value);
    // Typing isn't a new page: keep the scroll and the history as they are.
    setParams(fresh, { replace: true, preventScrollReset: true });
  }

  useEffect(() => {
    if (!linked) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`note-${linked}`)?.scrollIntoView({ block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [linked]);

  const choices = notePlaceChoices(context);
  const shown = findNotes(notes, search, at || null);
  const filtering = search.trim() !== "" || at !== "";

  async function add(fields: { date: FieldNote["date"]; text: string; places: Place[] }) {
    const note = newNote(fields);
    const ok = await saveNotes(adapter, [note, ...notes]);
    // Open it, so photos can be added straight away.
    if (ok) setEditingId(note.id);
    return ok;
  }

  async function edit(id: string, fields: { date: FieldNote["date"]; text: string; places: Place[] }) {
    const now = new Date().toISOString();
    return saveNotes(
      adapter,
      notes.map((note) => (note.id === id ? { ...note, ...fields, updatedAt: now } : note)),
    );
  }

  async function remove(id: string) {
    const ok = await saveNotes(adapter, notes.filter((note) => note.id !== id));
    if (ok) setEditingId(null);
    return ok;
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="heading-1">Field notes</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          What you notice on the land that isn't part of a project — wildlife, weeds, water, weather. A
          project's own observations go in its monitoring log.
        </p>
      </div>

      <section aria-labelledby="new-note-heading" className="flex flex-col gap-3">
        <h2 id="new-note-heading" className="heading-2">
          Add a note
        </h2>
        <NoteForm choices={choices} submitLabel="Add note" onSave={add} />
        <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your notes." />
      </section>

      <section aria-labelledby="notes-heading" className="flex flex-col gap-4">
        <h2 id="notes-heading" className="heading-2">
          Your notes
        </h2>
        {notes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No field notes yet — add the first one above.</p>
        ) : (
          <>
            <div role="search" className="flex flex-wrap items-end gap-3">
              <div className="grid min-w-48 flex-1 gap-1">
                <label htmlFor="notes-search" className="text-sm text-foreground">
                  Search notes
                </label>
                <Input
                  id="notes-search"
                  type="search"
                  value={search}
                  placeholder="bluebird, broom, creek…"
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              {choices.length > 0 && (
                <div className="grid gap-1">
                  <label htmlFor="notes-place" className="text-sm text-foreground">
                    Where
                  </label>
                  <select
                    id="notes-place"
                    className={SELECT_CLASS}
                    value={at}
                    onChange={(event) => setAt(event.target.value)}
                  >
                    <option value="">All places</option>
                    {choices.map((choice) => (
                      <option key={choice.place} value={choice.place}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {filtering && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => update({ q: "", at: "", note: "" })}
                >
                  Clear
                </Button>
              )}
            </div>
            <p className="text-sm text-muted-foreground" role="status">
              {filtering
                ? `${shown.length} of ${notes.length} ${notes.length === 1 ? "note" : "notes"}`
                : `${notes.length} ${notes.length === 1 ? "note" : "notes"}`}
            </p>
            {shown.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes match.</p>
            ) : (
              notesByYear(shown).map((group) => (
                <section key={group.heading} aria-label={group.heading} className="flex flex-col gap-3">
                  <h3 className="text-sm font-medium text-muted-foreground">{group.heading}</h3>
                  <ul className="flex flex-col gap-3">
                    {group.notes.map((note) => (
                      <NoteCard
                        key={note.id}
                        adapter={adapter}
                        note={note}
                        context={context}
                        choices={choices}
                        editing={editingId === note.id}
                        highlighted={linked === note.id}
                        onEdit={(editing) => setEditingId(editing ? note.id : null)}
                        onSave={(fields) => edit(note.id, fields)}
                        onDelete={() => remove(note.id)}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </>
        )}
      </section>
    </div>
  );
}
