import { z } from "zod";
import { LandTypeSchema } from "./property";

/**
 * Management zones — `properties/<id>/zones.json`, the table under the
 * property map on template p. 3: zone or unit, acres, and description /
 * main uses / notes (see docs/plan-template-mapping.md). Kept in the order
 * the user arranges them.
 */
export const ZoneSchema = z.object({
  /** Stable, so later plan items (actions, photo points) can refer to a zone. */
  id: z.string(),
  name: z.string().min(1),
  /** `null` means not entered yet — distinct from a real 0. */
  acres: z.number().nonnegative().nullable(),
  /** Which of the property's acreage lines the zone counts toward; `null` means not set (docs/zone-acreage.md). */
  landType: LandTypeSchema.nullable().default(null),
  /** Description, main uses, notes. */
  description: z.string(),
});

export type Zone = z.infer<typeof ZoneSchema>;

export const ZonesSchema = z.object({
  schemaVersion: z.literal(1),
  zones: z.array(ZoneSchema).refine((zones) => new Set(zones.map((z) => z.id)).size === zones.length, {
    message: "Zone ids must be unique.",
  }),
  updatedAt: z.iso.datetime(),
});

export type Zones = z.infer<typeof ZonesSchema>;

export function emptyZones(): Zones {
  return { schemaVersion: 1, zones: [], updatedAt: new Date().toISOString() };
}

/** The sum of the zones' acres that have been entered, or `null` if none have. */
export function zonesAcreageTotal(zones: Pick<Zone, "acres">[]): number | null {
  const entered = zones.map((zone) => zone.acres).filter((acres): acres is number => acres !== null);
  return entered.length === 0 ? null : entered.reduce((sum, acres) => sum + acres, 0);
}
