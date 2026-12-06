import { useOutletContext } from "react-router";
import { ResourcesList } from "@/features/references/ResourcesList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Resources — the program's bibliography (docs/margin-objects.md). */
export function ResourcesPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const references = usePlanStore((state) => state.references);

  // RequirePlanFolder only renders this route once the plan (and so this) is ready.
  if (!references) return null;

  return <ResourcesList adapter={adapter} references={references} />;
}
