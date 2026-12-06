import { z } from "zod";

/**
 * A property's vision statement — free-form rich text, stored as HTML so the
 * file stays readable without the app (see CLAUDE.md, "when you are unsure").
 * `schemaVersion` exists so a future shape change can migrate explicitly
 * rather than silently (see CLAUDE.md, "Things not to do").
 */
export const VisionSchema = z.object({
  schemaVersion: z.literal(1),
  /** The vision statement's rich text content, as HTML from the TipTap editor. */
  html: z.string(),
  /** When this vision statement was last saved. */
  updatedAt: z.iso.datetime(),
});

export type Vision = z.infer<typeof VisionSchema>;

/** What a property has before anyone has written a vision statement yet. */
export function emptyVision(): Vision {
  return {
    schemaVersion: 1,
    html: "",
    updatedAt: new Date().toISOString(),
  };
}
