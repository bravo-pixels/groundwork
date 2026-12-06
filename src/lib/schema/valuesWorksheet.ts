import { z } from "zod";
import worksheetJson from "../../../program-resources/values-worksheet.json";

/**
 * Worksheet 1, "My land stewardship values" (EM 9335, p. 8) — shipped
 * program canon, not user data. The topics live in
 * `program-resources/values-worksheet.json` (see docs/sources.md); this file
 * validates that JSON once at load, so a bad edit to it fails loudly in tests
 * rather than quietly showing a broken worksheet.
 *
 * Topic `id`s are what a user's answers are keyed by in `values.json` — never
 * change or reuse one. A topic's `label` can be corrected freely.
 */
export const ValuesWorksheetSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    publication: z.string(),
    title: z.string(),
    page: z.number().int().positive(),
    credit: z.string(),
  }),
  title: z.string(),
  intro: z.string(),
  question: z.string(),
  topics: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/, "Topic ids are lowercase-kebab-case."),
        label: z.string().min(1),
      }),
    )
    .min(1)
    .refine((topics) => new Set(topics.map((t) => t.id)).size === topics.length, {
      message: "Topic ids must be unique.",
    }),
  otherTopicSlots: z.number().int().nonnegative(),
});

export type ValuesWorksheet = z.infer<typeof ValuesWorksheetSchema>;

export const VALUES_WORKSHEET: ValuesWorksheet = ValuesWorksheetSchema.parse(worksheetJson);
