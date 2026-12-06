import { Link, useOutletContext, useParams } from "react-router";
import { planStartYear } from "@/features/reviews/reviewRules";
import { ReviewEditor } from "@/features/reviews/ReviewEditor";
import { newReview, type ReviewCheck } from "@/lib/schema/reviews";
import { usePlanStore } from "@/stores/plan";
import { today } from "@/features/actions/monitoring";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** One year's review — the saved one, or a new one for that year until it's saved. */
export function ReviewPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const { year: yearParam } = useParams();
  const reviews = usePlanStore((state) => state.reviews);
  const actions = usePlanStore((state) => state.actions);
  const photos = usePlanStore((state) => state.photos);
  const property = usePlanStore((state) => state.property);
  const vision = usePlanStore((state) => state.vision);
  const goals = usePlanStore((state) => state.goals);
  const assessments = usePlanStore((state) => state.assessments);
  const notes = usePlanStore((state) => state.notes);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!reviews || !actions || !photos || !property || !vision || !goals || !assessments || !notes) return null;

  const year = Number(yearParam);
  if (!/^\d{4}$/.test(yearParam ?? "") || year > new Date().getFullYear()) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="heading-1">No review for that year</h1>
        <p className="text-sm text-muted-foreground">
          A review looks back on a year that has started.{" "}
          <Link to="/review" className="text-foreground underline underline-offset-2">
            Back to Annual review
          </Link>
        </p>
      </div>
    );
  }

  const existing = reviews.reviews.find((review) => review.year === year);
  const initial = existing ?? newReview(year, { reviewedOn: today() });
  // Sections never saved keep the time the empty file was made up on load, so they count only once written.
  const chosen = property.assessments
    .map((id) => assessments[id])
    .filter((a) => a.assessedOn !== null || Object.keys(a.answers).length > 0);
  const latest = (dates: string[]) => [...dates].sort().reverse()[0] ?? null;
  const lastSaved: Record<ReviewCheck, string | null> = {
    vision: vision.html.trim() ? vision.updatedAt : null,
    goals: goals.goals.length || goals.realityCheck.trim() ? goals.updatedAt : null,
    actions: actions.actions.length ? actions.updatedAt : null,
    assessments: latest(chosen.map((a) => a.updatedAt)),
  };

  return (
    <ReviewEditor
      // A new review is made up afresh on each render; the editor reads it once, and remounts with the saved one.
      key={existing?.id ?? `new-${year}`}
      adapter={adapter}
      initial={initial}
      reviews={reviews.reviews}
      actions={actions.actions}
      photos={photos.photos}
      notes={notes.notes}
      startYear={planStartYear(property.cover.planDate, reviews.reviews)}
      lastSaved={lastSaved}
    />
  );
}
