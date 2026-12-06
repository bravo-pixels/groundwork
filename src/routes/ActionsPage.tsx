import { useOutletContext } from "react-router";
import { ActionsList } from "@/features/actions/ActionsList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Template pp. 11–12: the priority actions, and follow-ups waiting to become actions. */
export function ActionsPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const actions = usePlanStore((state) => state.actions);
  const goals = usePlanStore((state) => state.goals);
  const property = usePlanStore((state) => state.property);
  const assessments = usePlanStore((state) => state.assessments);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!actions || !goals || !property || !assessments) return null;

  return (
    <ActionsList
      adapter={adapter}
      actions={actions.actions}
      goals={goals.goals}
      chosen={property.assessments}
      assessments={assessments}
    />
  );
}
