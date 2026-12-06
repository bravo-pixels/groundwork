import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type { Action } from "@/lib/schema/actions";
import type { FieldNote } from "@/lib/schema/notes";
import type { Photo } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import { newestYearFirst, type AnnualReview } from "@/lib/schema/reviews";
import { reviewSummary, yearAtAGlance } from "./reviewRules";

interface ReviewsListProps {
  reviews: AnnualReview[];
  actions: Action[];
  photos: Photo[];
  notes: FieldNote[];
  /** The year a new review would look back on, or `null` if this year and last are both reviewed. */
  nextYear: number | null;
}

/** The years reviewed, newest first, and a way to start the next (docs/annual-review.md). */
export function ReviewsList({ reviews, actions, photos, notes, nextYear }: ReviewsListProps) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Annual review</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Review your plan once a year to schedule activities and chart your progress, and consider a fuller
          update every five years as your goals shift.
        </p>
      </div>
      {nextYear !== null && (
        <div>
          <Button asChild>
            <Link to={`/review/${nextYear}`}>Review {nextYear}</Link>
          </Button>
        </div>
      )}
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No reviews yet — once a year, look back on what got done and choose what comes next.
        </p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Your reviews">
          {newestYearFirst(reviews).map((review) => (
            <li key={review.id} className="rounded-lg border border-border bg-card px-3 py-2 text-card-foreground">
              <Link to={`/review/${review.year}`} className="font-medium underline-offset-2 hover:underline">
                {review.year}
              </Link>
              <p className="text-sm text-muted-foreground">
                {[review.reviewedOn ? `Reviewed ${formatPlanDate(review.reviewedOn)}` : "", reviewSummary(review, yearAtAGlance(review.year, actions, photos, notes))]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
