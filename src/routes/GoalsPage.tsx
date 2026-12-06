import { useOutletContext } from "react-router";
import { GoalsEditor } from "@/features/goals/GoalsEditor";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Template p. 10: major goals and the reality check. */
export function GoalsPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const goals = usePlanStore((state) => state.goals);
  const vision = usePlanStore((state) => state.vision);
  const property = usePlanStore((state) => state.property);
  const assessments = usePlanStore((state) => state.assessments);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!goals || !vision || !property || !assessments) return null;

  return (
    <GoalsEditor
      adapter={adapter}
      initial={goals}
      visionHtml={vision.html}
      chosen={property.assessments}
      assessments={assessments}
    />
  );
}
