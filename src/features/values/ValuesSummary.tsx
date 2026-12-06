import { Link } from "react-router";
import type { Rating, Values } from "@/lib/schema/values";
import { VALUES_WORKSHEET } from "@/lib/schema/valuesWorksheet";
import { RATING_LABELS } from "./ratingLabels";

/** Only these columns are shown — they're what a vision statement should speak to. */
const SHOWN: Rating[] = ["very-important", "somewhat-important"];

/**
 * A short read-only digest of the values worksheet, for the Vision screen:
 * EM 9335 suggests completing Worksheet 1 "to jump start your thinking"
 * before writing a vision, so what mattered most should be in view while
 * writing it.
 */
export function ValuesSummary({ values }: { values: Values }) {
  const answers = [
    ...VALUES_WORKSHEET.topics.map((topic) => ({ label: topic.label, rating: values.ratings[topic.id] })),
    ...values.others.map((other) => ({ label: other.label, rating: other.rating ?? undefined })),
  ];
  const groups = SHOWN.map((rating) => ({
    rating,
    labels: answers.filter((answer) => answer.rating === rating).map((answer) => answer.label),
  })).filter((group) => group.labels.length > 0);

  return (
    <section
      aria-labelledby="values-summary-heading"
      className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-card-foreground"
    >
      <h2 id="values-summary-heading" className="heading-2">
        From your stewardship values
      </h2>
      {groups.length === 0 ? (
        <p className="mt-1 text-muted-foreground">
          You haven't marked anything as important yet.{" "}
          <Link to="/values" className="underline underline-offset-2 hover:text-foreground">
            Fill in the values worksheet
          </Link>{" "}
          — it's a good way to get started on your vision.
        </p>
      ) : (
        <>
          <dl className="mt-2 grid gap-2">
            {groups.map((group) => (
              <div key={group.rating}>
                <dt className="text-xs text-muted-foreground">{RATING_LABELS[group.rating]}</dt>
                <dd>{group.labels.join("; ")}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2">
            <Link
              to="/values"
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Change your values
            </Link>
          </p>
        </>
      )}
    </section>
  );
}
