import { useOutletContext } from "react-router";
import { ValuesWorksheet } from "@/features/values/ValuesWorksheet";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function ValuesPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const values = usePlanStore((state) => state.values);

  // RequirePlanFolder only renders this route once the plan (and so `values`) is ready.
  if (!values) return null;

  return <ValuesWorksheet adapter={adapter} initialValues={values} />;
}
