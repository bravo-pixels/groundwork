import { z } from "zod";
import promptsJson from "../../../program-resources/description-prompts.json";
import type { DescriptionPart } from "@/lib/schema/description";

const PartSchema = z.object({ heading: z.string().min(1), prompt: z.string().min(1) });

/**
 * Template p. 4's headings and prompts — OSU's text, shipped as program canon
 * in `program-resources/description-prompts.json` (see NOTICE.md) and
 * validated once at load. Terrain has no prompt on the template; that one is
 * Groundwork's own, kept here.
 */
const DescriptionPromptsSchema = z.object({
  schemaVersion: z.literal(1),
  transcription: z.object({ source: z.string(), notes: z.array(z.string()) }),
  parts: z.object({
    history: PartSchema,
    currentUses: PartSchema,
    landscapeContext: PartSchema,
  }),
});

const fromTemplate = DescriptionPromptsSchema.parse(promptsJson).parts;

export const PARTS: Record<DescriptionPart, { heading: string; prompt: string }> = {
  history: fromTemplate.history,
  terrain: {
    heading: "Terrain and topography",
    prompt:
      "Describe the lay of the land: how steep it is and which way the slopes face, its elevation, how water drains across it, and any notable landforms such as ridges, draws or flats.",
  },
  currentUses: fromTemplate.currentUses,
  landscapeContext: fromTemplate.landscapeContext,
};
