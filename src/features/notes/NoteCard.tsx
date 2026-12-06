import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { placeInfo, type PlaceContext, type PlaceInfo } from "@/features/photos/photoList";
import { SectionAttachments } from "@/features/attachments/SectionAttachments";
import { SectionPhotos } from "@/features/photos/SectionPhotos";
import type { FieldNote } from "@/lib/schema/notes";
import { place } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { cn } from "@/lib/utils";
import { NoteForm, type NoteFields } from "./NoteForm";

interface NoteCardProps {
  adapter: StorageAdapter;
  note: FieldNote;
  context: PlaceContext;
  choices: PlaceInfo[];
  editing: boolean;
  /** The note a link elsewhere pointed to — marked, so it's easy to find. */
  highlighted?: boolean;
  onEdit: (editing: boolean) => void;
  onSave: (fields: NoteFields) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

/** One field note: its date, text, places and photos — or, while editing, its form and photo buttons. */
export function NoteCard({ adapter, note, context, choices, editing, highlighted, onEdit, onSave, onDelete }: NoteCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const places = note.places.map((at) => placeInfo(at, context)).filter((info): info is PlaceInfo => info !== null);
  const date = note.date ? formatPlanDate(note.date) : "Date not known";

  if (editing) {
    return (
      <li id={`note-${note.id}`} className="flex scroll-mt-4 flex-col gap-4 rounded-lg border border-border bg-card p-3 text-card-foreground">
        <NoteForm
          note={note}
          choices={choices}
          submitLabel="Save note"
          onSave={async (fields) => {
            const ok = await onSave(fields);
            if (ok) onEdit(false);
            return ok;
          }}
          onCancel={() => onEdit(false)}
        />
        <SectionPhotos adapter={adapter} place={place.note(note.id)} compact />
        <SectionAttachments adapter={adapter} place={place.note(note.id)} placeName="this note" />
        <div>
          {confirmingDelete ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Delete this note? Its photos stay in your plan.</span>
              <Button type="button" variant="destructive" size="sm" onClick={() => void onDelete()}>
                Yes, delete it
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)}>
              Delete note
            </Button>
          )}
        </div>
      </li>
    );
  }

  return (
    <li
      id={`note-${note.id}`}
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-card p-3 text-card-foreground",
        highlighted ? "border-primary ring-2 ring-primary/40" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-foreground tabular-nums">{date}</p>
        <Button type="button" variant="ghost" size="sm" aria-label={`Edit the note of ${date}`} onClick={() => onEdit(true)}>
          Edit
        </Button>
      </div>
      <p className="text-sm whitespace-pre-line text-foreground">{note.text}</p>
      {places.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {places.map((info, index) => (
            <span key={info.place}>
              {index > 0 && " · "}
              <Link to={info.to} className="underline underline-offset-2 hover:text-foreground">
                {info.label}
              </Link>
            </span>
          ))}
        </p>
      )}
      <SectionPhotos adapter={adapter} place={place.note(note.id)} compact readOnly />
      <SectionAttachments adapter={adapter} place={place.note(note.id)} placeName="this note" readOnly />
    </li>
  );
}
