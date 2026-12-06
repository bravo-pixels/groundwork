import { z } from "zod";

/**
 * `groundwork.json` — the index at the root of the plan folder (see
 * CLAUDE.md, "Data model"). For now it only lists properties; app version
 * and settings join this shape once something actually needs them.
 *
 * Each entry is just enough to list and find a property — its id (which
 * names its `properties/<id>/` folder) and a copy of its name. The
 * property's real data lives in that folder's `property.json`; the plan
 * store's `saveProperty` keeps this copy of the name in sync.
 */
export const GroundworkIndexSchema = z.object({
  schemaVersion: z.literal(1),
  /**
   * The newest Groundwork that has opened this plan, so an older one knows
   * not to save over fields it doesn't understand: it opens the plan
   * read-only (docs/audit-2026-11.md, A-04). Absent in plans from before 1.0.1.
   */
  appVersion: z.string().optional(),
  properties: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
    }),
  ),
});

export type GroundworkIndex = z.infer<typeof GroundworkIndexSchema>;
export type PropertyIndexEntry = GroundworkIndex["properties"][number];
