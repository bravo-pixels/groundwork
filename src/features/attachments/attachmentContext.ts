import type { PlaceContext } from "@/features/photos/photoList";
import { usePlanStore } from "@/stores/plan";

/** What an attachment's places can name — whatever the plan has now; `null` until it's loaded. */
export function usePlaceContext(): PlaceContext | null {
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);
  const notes = usePlanStore((state) => state.notes);
  if (!photoPoints || !zones || !chosen || !actions || !notes) return null;
  return { points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes };
}
