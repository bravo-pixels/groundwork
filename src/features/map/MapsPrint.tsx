import { PrintHeading } from "@/features/export/PrintHeading";
import { WritingLines } from "@/features/export/WritingLines";
import type { Maps } from "@/lib/schema/maps";
import { zonesAcreageTotal, type Zones } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { PrintedMap } from "./PrintedMap";

interface MapsPrintProps {
  adapter: StorageAdapter;
  propertyId: string;
  maps: Maps;
  zones: Zones;
}

/** How many empty zone rows print when none are listed — room to write them in. */
const BLANK_ZONE_ROWS = 5;

/**
 * Template p. 3: every map, in the user's order, then the one management
 * zones table. With no map, a framed space to paste or draw one in.
 */
export function MapsPrint({ adapter, propertyId, maps, zones }: MapsPrintProps) {
  const total = zonesAcreageTotal(zones.zones);
  return (
    <>
      {maps.maps.length === 0 ? (
        <div className="flex h-[5in] items-center justify-center border border-foreground/40 font-sans text-xs text-muted-foreground">
          Insert aerial photo or map
        </div>
      ) : (
        maps.maps.map((map) => <PrintedMap key={map.id} adapter={adapter} propertyId={propertyId} map={map} />)
      )}

      <div>
        <PrintHeading>Management zones</PrintHeading>
        <table className="mt-2 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-foreground/60">
              <th scope="col" className="w-40 py-1 pr-3 text-left font-sans font-medium">
                Zone or unit
              </th>
              <th scope="col" className="w-20 py-1 pr-3 text-right font-sans font-medium">
                Acres
              </th>
              <th scope="col" className="py-1 text-left font-sans font-medium">
                Description, main uses, notes
              </th>
            </tr>
          </thead>
          <tbody className="font-serif">
            {zones.zones.map((zone) => (
              <tr key={zone.id} className="border-b border-foreground/20 align-top break-inside-avoid">
                <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                  {zone.name}
                </th>
                <td className="py-1.5 pr-3 text-right tabular-nums">{zone.acres?.toLocaleString() ?? ""}</td>
                <td className="py-1.5 whitespace-pre-line">{zone.description}</td>
              </tr>
            ))}
            {zones.zones.length === 0 &&
              Array.from({ length: BLANK_ZONE_ROWS }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td colSpan={3}>
                    <WritingLines />
                  </td>
                </tr>
              ))}
            {total !== null && (
              <tr className="border-b border-foreground/60">
                <th scope="row" className="py-1.5 pr-3 text-left font-sans font-semibold">
                  Total
                </th>
                <td className="py-1.5 pr-3 text-right font-semibold tabular-nums">{total.toLocaleString()}</td>
                <td />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
