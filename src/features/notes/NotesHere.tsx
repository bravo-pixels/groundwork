import { useId } from "react";
import { Link } from "react-router";
import type { Place } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import { usePlanStore } from "@/stores/plan";
import { notesAt } from "./noteList";

/**
 * The field notes naming one place — an assessment, a photo point — newest
 * first, as material for the next look (docs/field-notes.md, Decision 6).
 * Nothing at all when there are none; notes are written on Field notes.
 */
export function NotesHere({ at, level = 3 }: { at: Place; /** 2 where the notes are a section of the page. */ level?: 2 | 3 }) {
  const Heading = level === 2 ? "h2" : "h3";
  const notes = usePlanStore((state) => state.notes?.notes);
  const headingId = useId();
  if (!notes) return null;
  const here = notesAt(notes, at);
  if (here.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <Heading id={headingId} className={level === 2 ? "heading-2" : "heading-3"}>
        Field notes
      </Heading>
      <ul className="flex flex-col gap-2">
        {here.map((note) => (
          <li key={note.id} className="text-sm">
            <Link
              to={`/notes?note=${note.id}`}
              className="text-muted-foreground tabular-nums underline underline-offset-2 hover:text-foreground"
            >
              {note.date ? formatPlanDate(note.date) : "Date not known"}
            </Link>
            {" — "}
            <span className="whitespace-pre-line text-foreground">{note.text}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm">
        <Link to="/notes" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
          All field notes
        </Link>
      </p>
    </section>
  );
}
