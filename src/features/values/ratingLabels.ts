import type { Rating } from "@/lib/schema/values";

/** The worksheet's column headings, in the paper's order. */
export const RATING_LABELS: Record<Rating, string> = {
  "very-important": "Very important",
  "somewhat-important": "Somewhat important",
  "not-important": "Not important",
  undecided: "Undecided",
};
