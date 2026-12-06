import { z } from "zod";

/**
 * A property's description — `properties/<id>/description.json`. Template
 * p. 4, an optional section in four parts, each rich text stored as HTML
 * (see docs/plan-template-mapping.md). Its own file, like vision.json, so
 * property.json stays small.
 */
export const DescriptionSchema = z.object({
  schemaVersion: z.literal(1),
  /** Background and history: "This is what I know about the history of my property." */
  history: z.string(),
  /** Terrain and topography. */
  terrain: z.string(),
  /** Current uses — how the property is used, and how often the owner is there. */
  currentUses: z.string(),
  /** Landscape context — how the property fits into the surrounding landscape. */
  landscapeContext: z.string(),
  /** When the description was last saved. */
  updatedAt: z.iso.datetime(),
});

export type Description = z.infer<typeof DescriptionSchema>;

/** The four parts, in the template's order. */
export const DESCRIPTION_PARTS = ["history", "terrain", "currentUses", "landscapeContext"] as const;
export type DescriptionPart = (typeof DESCRIPTION_PARTS)[number];

/** What a property has before anyone has written a description. */
export function emptyDescription(): Description {
  return {
    schemaVersion: 1,
    history: "",
    terrain: "",
    currentUses: "",
    landscapeContext: "",
    updatedAt: new Date().toISOString(),
  };
}
