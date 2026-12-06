import type { ReactNode } from "react";
import { PrintHeading } from "@/features/export/PrintHeading";
import { placeInfo, type PlaceContext, type PlaceInfo } from "@/features/photos/photoList";
import type { FieldNote } from "@/lib/schema/notes";
import { place, type Place } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import { notesByYear } from "./noteList";

interface NotesPrintProps {
  notes: FieldNote[];
  context: PlaceContext;
  /** A note's photos, printed after it — or nothing when photos are left out. */
  photosOf: (at: Place) => ReactNode;
}

/** Longer than this, about a third of a sheet, a note may split across sheets. */
const LONG_NOTE = 1200;

/**
 * Field notes on paper (docs/field-notes.md, Decision 7): newest first under
 * their years, each with its date, places and text, then its photos.
 */
export function NotesPrint({ notes, context, photosOf }: NotesPrintProps) {
  return (
    <>
      {notesByYear(notes).map((group) => (
        <div key={group.heading} className="space-y-3">
          <PrintHeading>{group.heading}</PrintHeading>
          {group.notes.map((note) => {
            const places = note.places
              .map((at) => placeInfo(at, context))
              .filter((info): info is PlaceInfo => info !== null)
              .map((info) => info.label);
            return (
              <div key={note.id} className="space-y-2">
                {/* A short note stays whole; a long one may run onto the next sheet. */}
                <div className={note.text.length <= LONG_NOTE ? "break-inside-avoid" : undefined}>
                  <p className="break-after-avoid font-sans text-xs font-medium tabular-nums">
                    {note.date ? formatPlanDate(note.date) : "Date not known"}
                    {places.length > 0 && <span className="font-normal"> · {places.join(", ")}</span>}
                  </p>
                  <p className="font-serif whitespace-pre-line">{note.text}</p>
                </div>
                {photosOf(place.note(note.id))}
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
