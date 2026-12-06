import { useOutletContext } from "react-router";
import { PropertyEditor } from "@/features/property/PropertyEditor";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function PropertyPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const property = usePlanStore((state) => state.property);

  // RequirePlanFolder only renders this route once the plan (and so `property`) is ready.
  if (!property) return null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Your property</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your plan's cover page and property information — the first two pages of the paper
          plan. Fill in what you know; everything here can change later.
        </p>
      </div>
      <PropertyEditor adapter={adapter} initialProperty={property} fields="all" />
    </div>
  );
}
