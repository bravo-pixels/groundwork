import { Link } from "react-router";
import type { MapEntry } from "@/lib/schema/maps";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { Property } from "@/lib/schema/property";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { CoverMap } from "./CoverMap";

interface CoverStripProps {
  adapter: StorageAdapter;
  property: Property;
  firstMap: MapEntry | undefined;
}

/**
 * The plan's cover at a glance: name, the main details, then the first map
 * on Map and zones — whichever is first in that page's order — the full width
 * of the column.
 */
export function CoverStrip({ adapter, property, firstMap }: CoverStripProps) {
  const county = property.county.trim();
  const details = [
    property.acreage !== null && `${property.acreage} acres`,
    county && (/county$/i.test(county) ? county : `${county} County`),
    property.cover.ownerName.trim(),
    property.cover.planDate && `plan ${formatPlanDate(property.cover.planDate)}`,
  ].filter((detail): detail is string => !!detail);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="heading-1">{property.name}</h1>
        {details.length > 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{details.join(" · ")}</p>
        ) : (
          <p className="mt-1 text-sm">
            <Link to="/property" className="underline underline-offset-2">
              Add your property details
            </Link>
          </p>
        )}
      </div>
      {firstMap && <CoverMap adapter={adapter} propertyId={property.id} map={firstMap} />}
    </div>
  );
}
