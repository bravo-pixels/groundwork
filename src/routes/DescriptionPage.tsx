import { useOutletContext } from "react-router";
import { DescriptionEditor } from "@/features/description/DescriptionEditor";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function DescriptionPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const description = usePlanStore((state) => state.description);

  // RequirePlanFolder only renders this route once the plan (and so `description`) is ready.
  if (!description) return null;

  return <DescriptionEditor adapter={adapter} initialDescription={description} />;
}
