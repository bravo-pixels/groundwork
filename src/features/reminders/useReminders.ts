import { usePlanStore } from "@/stores/plan";
import { buildReminders, type Reminder } from "./reminderRules";

/** The open plan's reminders as of now, or `null` until the plan has loaded. */
export function useReminders(): Reminder[] | null {
  const actions = usePlanStore((state) => state.actions?.actions);
  const points = usePlanStore((state) => state.photoPoints?.points);
  const photos = usePlanStore((state) => state.photos?.photos);
  if (!actions || !points || !photos) return null;
  return buildReminders({ actions, photoPoints: points, photos, now: new Date() });
}
