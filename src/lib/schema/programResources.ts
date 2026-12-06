import { z } from "zod";
import bibliographyJson from "../../../program-resources/bibliography.json";
import planResourcesJson from "../../../program-resources/plan-resources.json";

/**
 * Program canon for References and Resources (docs/margin-objects.md),
 * validated at import: EM 9335's own resource links (p. 6), and the
 * bibliography of the program's publications and course readings.
 */

const PlanResourceSchema = z.object({
  /** Which part of the plan it helps with. */
  section: z.enum(["map", "photos"]),
  group: z.string().min(1),
  title: z.string().min(1),
  source: z.string().optional(),
  url: z.url(),
  /** Not in EM 9335: added from the course's Canvas pages (docs/sources.md). */
  from: z.literal("course-2026").optional(),
});
export type PlanResource = z.infer<typeof PlanResourceSchema>;

const PlanResourcesSchema = z.object({ source: z.string(), links: z.array(PlanResourceSchema) });

export const PLAN_RESOURCES = PlanResourcesSchema.parse(planResourcesJson).links;

const BibliographyEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  group: z.enum(["plan", "readings"]),
  /** The course week a reading was handed out in. */
  week: z.number().int().min(1).optional(),
  authors: z.string().nullable(),
  year: z.string().nullable(),
  title: z.string().min(1),
  /** The book a chapter or essay is from. */
  container: z.string().optional(),
  edition: z.string().optional(),
  number: z.string().optional(),
  publisher: z.string().nullable(),
  url: z.url().nullable(),
  note: z.string().optional(),
});
export type BibliographyEntry = z.infer<typeof BibliographyEntrySchema>;

const BibliographySchema = z
  .object({
    source: z.string(),
    entries: z.array(BibliographyEntrySchema),
    transcriptionNotes: z.record(z.string(), z.string()),
  })
  .refine((b) => new Set(b.entries.map((e) => e.id)).size === b.entries.length, { message: "Entry ids must be unique." })
  .refine((b) => b.entries.every((e) => e.group !== "readings" || e.week !== undefined), {
    message: "A reading needs its week.",
  });

export const BIBLIOGRAPHY = BibliographySchema.parse(bibliographyJson).entries;
