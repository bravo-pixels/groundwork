import { useOutletContext } from "react-router";
import { MapsEditor } from "@/features/map/MapsEditor";
import { ZonesTable } from "@/features/map/ZonesTable";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Template p. 3: the property maps, and the one management zones table for all of them. */
export function MapPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const propertyId = usePlanStore((state) => state.propertyId);
  const property = usePlanStore((state) => state.property);
  const maps = usePlanStore((state) => state.maps);
  const zones = usePlanStore((state) => state.zones);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!propertyId || !property || !maps || !zones) return null;

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="heading-1">Map and zones</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          A map shows how the parts of your property fit together — the home site, outbuildings,
          woodlots, pastures, streams. Zones let you plan for each part on its own terms.
        </p>
      </div>
      <MapsEditor adapter={adapter} propertyId={propertyId} propertyName={property.name} initialMaps={maps} />
      <ZonesTable adapter={adapter} zones={zones} propertyAcreage={property.acreage} />
    </div>
  );
}
