import { Link } from "react-router";
import { planStartYear, reviewDue } from "@/features/reviews/reviewRules";
import { usePlanStore } from "@/stores/plan";

/**
 * A quiet line on Overview once a year has passed without a review
 * (docs/annual-review.md, Decision 8). Nothing at all otherwise. Other
 * reminders are in RemindersNote (docs/reminders.md).
 */
export function ReviewDueLine() {
  const reviews = usePlanStore((state) => state.reviews?.reviews);
  const planDate = usePlanStore((state) => state.property?.cover.planDate) ?? null;
  if (!reviews) return null;
  const due = reviewDue(new Date(), planStartYear(planDate, reviews), reviews);
  if (due === null) return null;
  return (
    <p className="text-sm text-muted-foreground">
      Time to review {due} —{" "}
      <Link to={`/review/${due}`} className="text-foreground underline underline-offset-2">
        look back on the year and plan the next
      </Link>
      .
    </p>
  );
}
