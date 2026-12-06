import { useOutletContext } from "react-router";
import { ValuesSummary } from "@/features/values/ValuesSummary";
import { VisionEditor } from "@/features/vision/VisionEditor";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function VisionPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const vision = usePlanStore((state) => state.vision);
  const values = usePlanStore((state) => state.values);

  // RequirePlanFolder only renders this route once the plan (and so both of these) is ready.
  if (!vision || !values) return null;

  return (
    <VisionEditor
      adapter={adapter}
      initialHtml={vision.html}
      aside={<ValuesSummary values={values} />}
    />
  );
}
