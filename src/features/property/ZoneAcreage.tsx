import { Link } from "react-router";
import { zonePath } from "@/features/map/zoneLinks";
import { acreageFromZones } from "@/lib/acreageLines";
import type { Zone } from "@/lib/schema/zones";

/** The acreage lines added up from the zones, read-only: each is changed on its zones' pages (docs/zone-acreage.md). */
export function ZoneAcreage({ zones }: { zones: Zone[] }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">Acres</th>
          <th scope="col">Land type</th>
          <th scope="col">Zones</th>
        </tr>
      </thead>
      <tbody>
        {acreageFromZones(zones).map((line) => (
          <tr key={line.key} className="border-b border-border align-top">
            <td className="w-16 py-2 pr-4 text-right tabular-nums text-foreground">
              {line.acres === null ? "" : Number(line.acres.toFixed(2))}
            </td>
            <th scope="row" className="py-2 pr-4 text-left font-normal text-foreground">
              {line.label}
            </th>
            <td className="w-2/5 py-2 text-muted-foreground">
              {line.zones.map((zone, i) => (
                <span key={zone.id}>
                  {i > 0 && ", "}
                  <Link to={zonePath(zone.id)} className="underline underline-offset-2">
                    {zone.name}
                  </Link>
                </span>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
