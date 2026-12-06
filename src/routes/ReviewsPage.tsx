import { planStartYear, yearToReview } from "@/features/reviews/reviewRules";
import { ReviewsList } from "@/features/reviews/ReviewsList";
import { usePlanStore } from "@/stores/plan";

/** The annual reviews, newest first (docs/annual-review.md). */
export function ReviewsPage() {
  const reviews = usePlanStore((state) => state.reviews);
  const actions = usePlanStore((state) => state.actions);
  const photos = usePlanStore((state) => state.photos);
  const property = usePlanStore((state) => state.property);
  const notes = usePlanStore((state) => state.notes);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!reviews || !actions || !photos || !property || !notes) return null;

  const start = planStartYear(property.cover.planDate, reviews.reviews);
  return (
    <ReviewsList
      reviews={reviews.reviews}
      actions={actions.actions}
      photos={photos.photos}
      notes={notes.notes}
      nextYear={yearToReview(new Date(), start, reviews.reviews)}
    />
  );
}
