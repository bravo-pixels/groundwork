import { z } from "zod";

/**
 * A property's answers to Worksheet 1, "My land stewardship values" —
 * `properties/<id>/values.json`. The worksheet's topics themselves are
 * program canon (see `valuesWorksheet.ts`); this is only what the user chose.
 */

/** The worksheet's four columns, in the order the paper prints them. */
export const RATINGS = ["very-important", "somewhat-important", "not-important", "undecided"] as const;
export const RatingSchema = z.enum(RATINGS);
export type Rating = z.infer<typeof RatingSchema>;

export const ValuesSchema = z.object({
  schemaVersion: z.literal(1),
  /**
   * Keyed by worksheet topic id. A topic with no entry hasn't been answered
   * yet — which is not the same as "undecided", a real answer.
   */
  ratings: z.record(z.string(), RatingSchema),
  /** The worksheet's "Other:" rows — topics the user writes in. */
  others: z.array(
    z.object({
      label: z.string().min(1),
      rating: RatingSchema.nullable(),
    }),
  ),
  /** When these answers were last saved. */
  updatedAt: z.iso.datetime(),
});

export type Values = z.infer<typeof ValuesSchema>;

/** What a property has before anyone has started the worksheet. */
export function emptyValues(): Values {
  return {
    schemaVersion: 1,
    ratings: {},
    others: [],
    updatedAt: new Date().toISOString(),
  };
}
