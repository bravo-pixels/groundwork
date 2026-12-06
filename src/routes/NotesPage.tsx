import { useOutletContext } from "react-router";
import { FieldNotes } from "@/features/notes/FieldNotes";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Field notes (docs/field-notes.md). */
export function NotesPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const notes = usePlanStore((state) => state.notes);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!notes || !photoPoints || !zones || !chosen || !actions) return null;

  return (
    <FieldNotes
      adapter={adapter}
      notes={notes.notes}
      context={{ points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes }}
    />
  );
}
