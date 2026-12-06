import type { LandType } from "@/lib/schema/property";
import type { Zone } from "@/lib/schema/zones";

/** The template's acreage lines (p. 2), in its order — also the land types a zone can have. */
export const ACREAGE_LINES: { key: LandType; label: string }[] = [
  { key: "homeSite", label: "Home site" },
  { key: "irrigated", label: "Irrigated (pasture, crops, orchard, etc.)" },
  { key: "nonIrrigated", label: "Non-irrigated (pasture, other)" },
  { key: "forestWoodland", label: "Forest or woodland" },
  { key: "oakHabitats", label: "Oak habitats (oak woodland, oak savannah)" },
  { key: "other", label: "Other (stream, wetland, other nonagricultural areas, etc.)" },
];

/** A land type as the Property page labels it. */
export function landTypeLabel(landType: LandType): string {
  return ACREAGE_LINES.find((line) => line.key === landType)!.label;
}

/**
 * The acreage lines added up from the zones (docs/zone-acreage.md): each
 * line's zones, and the sum of the acres entered for them, or `null` if none are.
 */
export function acreageFromZones(zones: Zone[]): { key: LandType; label: string; acres: number | null; zones: Zone[] }[] {
  return ACREAGE_LINES.map((line) => {
    const inLine = zones.filter((zone) => zone.landType === line.key);
    return { ...line, acres: sumAcres(inLine), zones: inLine };
  });
}

/** The sum of the acres entered, or `null` if none are — rounded so 0.1 + 0.2 is 0.3. */
function sumAcres(zones: Pick<Zone, "acres">[]): number | null {
  const entered = zones.map((zone) => zone.acres).filter((acres): acres is number => acres !== null);
  return entered.length === 0 ? null : Number(entered.reduce((sum, acres) => sum + acres, 0).toFixed(6));
}

/** The quiet notes under acreage lines added up from zones; never errors. */
export function zoneAcreageNotes(zones: Zone[], total: number | null): string[] {
  const names = (list: Zone[]) => list.map((zone) => zone.name).join(", ");
  const acres = (n: number) => `${Number(n.toFixed(2))} ${n === 1 ? "acre" : "acres"}`;
  const notes: string[] = [];

  const untyped = zones.filter((zone) => zone.acres !== null && zone.landType === null);
  if (untyped.length === 1) notes.push(`Not counted above, because it has no land type: ${names(untyped)}.`);
  if (untyped.length > 1) notes.push(`Not counted above, because they have no land type: ${names(untyped)}.`);

  const noAcres = zones.filter((zone) => zone.acres === null && zone.landType !== null);
  if (noAcres.length > 0) notes.push(`No acres entered yet: ${names(noAcres)}.`);

  const sum = sumAcres(zones);
  if (sum === null) return notes;
  if (total === null) {
    notes.push(`Your zones add up to ${acres(sum)}.`);
  } else if (total - sum >= 0.005) {
    const left = Number((total - sum).toFixed(6));
    notes.push(`${acres(left)} ${left === 1 ? "isn't" : "aren't"} in a zone yet.`);
  } else if (sum - total >= 0.005) {
    notes.push(`Your zones add up to ${acres(sum)}, more than the ${Number(total.toFixed(2))} total.`);
  }
  return notes;
}
