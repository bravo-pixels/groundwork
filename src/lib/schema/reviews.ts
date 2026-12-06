import { z } from "zod";
import { PlanDateSchema } from "./planDate";

/**
 * Annual reviews — `properties/<id>/reviews.json` (docs/annual-review.md).
 * EM 9335: "Review it once a year to schedule activities and chart your
 * progress. Consider updating the plan every five years." The template has
 * no page for it; this is an app addition. One review per year, newest first.
 */

/** The sections a review looks over (*Your plan still fits?*). */
export const REVIEW_CHECKS = ["vision", "goals", "actions", "assessments"] as const;
export type ReviewCheck = (typeof REVIEW_CHECKS)[number];

export const AnnualReviewSchema = z.object({
  id: z.string(),
  /** The calendar year looked back on — a review done in January 2027 is 2026's. */
  year: z.number().int().min(1800).max(2300),
  reviewedOn: PlanDateSchema.nullable(),
  /** How did the year go? — HTML. */
  lookingBack: z.string(),
  /** What's changed — on the land, in your life, in your circumstances? — HTML. */
  changes: z.string(),
  /** Sections looked over. */
  checked: z.array(z.enum(REVIEW_CHECKS)),
  /** Open actions to focus on in the year ahead. An id whose action was deleted is ignored. */
  focusActionIds: z.array(z.string()),
  /** Notes for the year ahead — HTML. */
  ahead: z.string(),
  /** This review was the five-year update; the count starts again from it. */
  fullUpdate: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type AnnualReview = z.infer<typeof AnnualReviewSchema>;

export const ReviewsSchema = z.object({
  schemaVersion: z.literal(1),
  reviews: z
    .array(AnnualReviewSchema)
    .refine((reviews) => new Set(reviews.map((r) => r.id)).size === reviews.length, {
      message: "Review ids must be unique.",
    })
    .refine((reviews) => new Set(reviews.map((r) => r.year)).size === reviews.length, {
      message: "There's one review per year.",
    }),
  updatedAt: z.iso.datetime(),
});
export type Reviews = z.infer<typeof ReviewsSchema>;

export function emptyReviews(): Reviews {
  return { schemaVersion: 1, reviews: [], updatedAt: new Date().toISOString() };
}

/** A new, empty review of `year`. */
export function newReview(year: number, fields: Partial<AnnualReview> = {}): AnnualReview {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    year,
    reviewedOn: null,
    lookingBack: "",
    changes: "",
    checked: [],
    focusActionIds: [],
    ahead: "",
    fullUpdate: false,
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

/** Newest year first. */
export function newestYearFirst(reviews: AnnualReview[]): AnnualReview[] {
  return [...reviews].sort((a, b) => b.year - a.year);
}
