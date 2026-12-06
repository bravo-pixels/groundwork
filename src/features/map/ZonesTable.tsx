import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { landTypeLabel } from "@/lib/acreageLines";
import { zonesAcreageTotal, type Zone, type Zones } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { acresText, zoneCounts, zoneCountsText, zonePath } from "./zoneLinks";

interface ZonesTableProps {
  adapter: StorageAdapter;
  zones: Zones;
  /** The property's total acreage, to compare the zones against. */
  propertyAcreage: number | null;
}

/**
 * Management zones (template p. 3) as the paper's table — zone or unit,
 * acres, and description / main uses / notes — each zone a link to its page,
 * where it's edited and everything naming it is gathered
 * (docs/related-items.md, *The zones table*). EM 9335 suggests dividing the
 * land by use, vegetation, soils and terrain, or access.
 */
export function ZonesTable({ adapter, zones, propertyAcreage }: ZonesTableProps) {
  const saveZones = usePlanStore((state) => state.saveZones);
  const actions = usePlanStore((state) => state.actions?.actions) ?? [];
  const points = usePlanStore((state) => state.photoPoints?.points) ?? [];
  const photos = usePlanStore((state) => state.photos?.photos) ?? [];
  const notes = usePlanStore((state) => state.notes?.notes) ?? [];
  const attachments = usePlanStore((state) => state.attachments?.attachments) ?? [];
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const list = zones.zones;

  async function save(next: Zone[], failed: string): Promise<boolean> {
    await saveZones(adapter, next);
    const state = usePlanStore.getState();
    if (state.saves.zones.status === "saved") return true;
    setError(`${state.saves.zones.error?.message ?? failed} Try again.`);
    return false;
  }

  /** Moves a zone one place earlier or later, saved straight away — there's no form to save. */
  async function move(from: number, to: number) {
    const next = [...list];
    const [zone] = next.splice(from, 1);
    next.splice(to, 0, zone!);
    setError(null);
    await save(next, "Couldn't move the zone.");
  }

  async function addZone(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Name the zone — what it is, like “Irrigated pasture” or “Oak woodland”.");
      return;
    }
    setError(null);
    setIsAdding(true);
    const zone: Zone = { id: crypto.randomUUID(), name: name.trim(), acres: null, landType: null, description: "" };
    const saved = await save([...list, zone], "Couldn't add the zone.");
    setIsAdding(false);
    if (saved) navigate(zonePath(zone.id));
  }

  const total = zonesAcreageTotal(list);
  let totalText = total === null ? null : `Your zones add up to ${acresText(total)}`;
  if (totalText && total !== null && propertyAcreage !== null && Math.abs(total - propertyAcreage) >= 0.005) {
    totalText += ` of your property's ${acresText(propertyAcreage)}`;
  }

  return (
    <section aria-labelledby="zones-heading" className="flex flex-col gap-4 pb-[52.5px]">
      <div>
        <h2 id="zones-heading" className="heading-2">
          Management zones
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Divide your property into zones you manage differently — by use (farm, forest, home
          site, wildlife reserve), by vegetation (pasture, oak woodland, mixed conifer), by soils
          and terrain, or by access. Roads, streams, fences and changes in vegetation often make
          good boundaries.
        </p>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No zones yet. Add one when you're ready.</p>
      ) : (
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th scope="col" className="w-[38%] py-2 pr-3 font-medium">
                Zone or unit
              </th>
              <th scope="col" className="w-16 py-2 pr-3 text-right font-medium">
                Acres
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Description, main uses, notes
              </th>
              <th scope="col" className="w-20 py-2">
                <span className="sr-only">Order</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((zone, i) => {
              const summary = zoneCountsText(zoneCounts(zone.id, { actions, points, photos, notes, attachments }), "dots");
              return (
                <tr key={zone.id} className="border-b border-border align-top">
                  <td className="py-2.5 pr-3">
                    <Link to={zonePath(zone.id)} className="font-medium text-foreground underline-offset-2 hover:underline">
                      {zone.name}
                    </Link>
                    {zone.landType && <p className="mt-0.5 text-xs text-muted-foreground">{landTypeLabel(zone.landType)}</p>}
                    {summary && <p className="mt-0.5 text-xs text-muted-foreground">{summary}</p>}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-foreground">
                    {zone.acres === null ? "" : Number(zone.acres.toFixed(2))}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-pre-line text-muted-foreground">{zone.description}</td>
                  <td className="py-1.5">
                    {list.length > 1 && (
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Move ${zone.name} up`}
                          disabled={i === 0}
                          onClick={() => void move(i, i - 1)}
                        >
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Move ${zone.name} down`}
                          disabled={i === list.length - 1}
                          onClick={() => void move(i, i + 1)}
                        >
                          <ArrowDown aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {totalText && (
        <p role="status" className="text-sm text-muted-foreground">
          {totalText}.
        </p>
      )}

      <form onSubmit={addZone} noValidate className="flex flex-col gap-1">
        <Label htmlFor="new-zone-name">Add a zone</Label>
        <div className="flex flex-wrap gap-2">
          <Input
            id="new-zone-name"
            className="max-w-xs"
            placeholder="Hay field"
            value={name}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "zones-error" : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" variant="outline" disabled={isAdding}>
            {isAdding ? "Adding…" : "Add zone"}
          </Button>
        </div>
        {error && (
          <p id="zones-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
