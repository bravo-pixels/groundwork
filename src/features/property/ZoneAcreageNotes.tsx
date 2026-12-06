import { zoneAcreageNotes } from "@/lib/acreageLines";
import type { Zone } from "@/lib/schema/zones";

/** The quiet notes under the total while the lines come from zones. */
export function ZoneAcreageNotes({ zones, total }: { zones: Zone[]; total: number | null }) {
  return (
    <div role="status" className="flex flex-col gap-1 text-sm text-muted-foreground">
      {zoneAcreageNotes(zones, total).map((note) => (
        <p key={note}>{note}</p>
      ))}
    </div>
  );
}
