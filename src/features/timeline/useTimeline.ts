import { usePlanStore } from "@/stores/plan";
import { buildTimeline, type Timeline } from "./timelineRules";

/** The open plan's timeline as of now, or `null` until the plan has loaded. */
export function useTimeline(): Timeline | null {
  const actions = usePlanStore((state) => state.actions?.actions);
  const reviews = usePlanStore((state) => state.reviews?.reviews);
  const planDate = usePlanStore((state) => state.property?.cover.planDate) ?? null;
  if (!actions || !reviews) return null;
  return buildTimeline({ actions, reviews, planDate, now: new Date() });
}
