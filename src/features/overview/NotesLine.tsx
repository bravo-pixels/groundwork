import { Link } from "react-router";
import { newestNotesFirst } from "@/lib/schema/notes";
import { formatPlanDate } from "@/lib/schema/planDate";
import { usePlanStore } from "@/stores/plan";

/** The field notes at a glance, beside the photos (docs/field-notes.md). Never "done" — it's a journal. */
export function NotesLine() {
  const notes = usePlanStore((state) => state.notes?.notes) ?? [];
  const latest = newestNotesFirst(notes).find((note) => note.date)?.date;
  return (
    <p className="text-sm text-muted-foreground">
      {notes.length > 0 ? (
        <>
          <Link to="/notes" className="text-foreground underline underline-offset-2">
            Field notes
          </Link>
          : {notes.length === 1 ? "1 note" : `${notes.length} notes`}
          {latest && ` · latest ${formatPlanDate(latest)}`}
        </>
      ) : (
        <>
          No field notes yet —{" "}
          <Link to="/notes" className="text-foreground underline underline-offset-2">
            jot down what you notice
          </Link>{" "}
          on the land: wildlife, weeds, water, weather.
        </>
      )}
    </p>
  );
}
