import { useOutletContext } from "react-router";
import { GuidelineChooser } from "@/features/assessments/GuidelineChooser";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function AssessmentsPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const property = usePlanStore((state) => state.property);
  const assessments = usePlanStore((state) => state.assessments);

  // RequirePlanFolder only renders this route once the plan is ready.
  if (!property || !assessments) return null;

  return <GuidelineChooser adapter={adapter} chosen={property.assessments} assessments={assessments} />;
}
