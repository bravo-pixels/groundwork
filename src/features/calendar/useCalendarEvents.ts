import { usePlanStore } from "@/stores/plan";
import { buildCalendarEvents, type CalendarEvent } from "./calendarEvents";

/** The open plan's calendar reminders as of now, or `null` until the plan has loaded. */
export function useCalendarEvents(): { events: CalendarEvent[]; propertyName: string } | null {
  const property = usePlanStore((state) => state.property);
  const actions = usePlanStore((state) => state.actions?.actions);
  const points = usePlanStore((state) => state.photoPoints?.points);
  const reviews = usePlanStore((state) => state.reviews?.reviews);
  if (!property || !actions || !points || !reviews) return null;
  const events = buildCalendarEvents({
    propertyId: property.id,
    propertyName: property.name,
    actions,
    photoPoints: points,
    reviews,
    planDate: property.cover.planDate,
    now: new Date(),
  });
  return { events, propertyName: property.name };
}
