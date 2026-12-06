import { placeInfo, type PlaceContext, type PlaceInfo } from "@/features/photos/photoList";
import type { Place } from "@/lib/schema/photo";

/**
 * The places a field note can name, in the plan's order: zones, photo points,
 * then the chosen guidelines (docs/field-notes.md, Decision 3). Never an
 * action — a project's observations go in its monitoring log.
 */
export function notePlaceChoices(context: PlaceContext): PlaceInfo[] {
  const places: Place[] = [
    ...context.zones.map((zone) => `zone:${zone.id}`),
    ...context.points.map((point) => `point:${point.id}`),
    ...context.assessments.map((id) => `assessment:${id}`),
  ];
  return places.map((place) => placeInfo(place, context)).filter((info): info is PlaceInfo => info !== null);
}
