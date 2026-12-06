import { useMemo } from "react";
import { usePlanStore } from "@/stores/plan";
import { planProgress, type PlanProgress } from "./progress";

/** The plan's progress (docs/overview.md), or null until the plan has loaded. */
export function usePlanProgress(): PlanProgress | null {
  const property = usePlanStore((state) => state.property);
  const description = usePlanStore((state) => state.description);
  const values = usePlanStore((state) => state.values);
  const vision = usePlanStore((state) => state.vision);
  const maps = usePlanStore((state) => state.maps);
  const zones = usePlanStore((state) => state.zones);
  const assessments = usePlanStore((state) => state.assessments);
  const goals = usePlanStore((state) => state.goals);
  const actions = usePlanStore((state) => state.actions);
  const reviews = usePlanStore((state) => state.reviews);

  return useMemo(
    () =>
      property && description && values && vision && maps && zones && assessments && goals && actions && reviews
        ? planProgress({ property, description, values, vision, maps, zones, assessments, goals, actions, reviews })
        : null,
    [property, description, values, vision, maps, zones, assessments, goals, actions, reviews],
  );
}
