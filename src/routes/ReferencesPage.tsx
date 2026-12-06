import { useOutletContext } from "react-router";
import { ReferencesList } from "@/features/references/ReferencesList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** References (docs/margin-objects.md). */
export function ReferencesPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const references = usePlanStore((state) => state.references);
  const chosen = usePlanStore((state) => state.property?.assessments);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!references || !chosen) return null;

  return <ReferencesList adapter={adapter} chosen={chosen} references={references} />;
}
