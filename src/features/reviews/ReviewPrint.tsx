import { actionDates, dollars } from "@/features/actions/actionText";
import { PrintField } from "@/features/export/PrintField";
import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintRichText } from "@/features/export/PrintRichText";
import type { Action } from "@/lib/schema/actions";
import type { FieldNote } from "@/lib/schema/notes";
import type { Photo } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { AnnualReview, ReviewCheck } from "@/lib/schema/reviews";
import { yearAtAGlance } from "./reviewRules";

const CHECK_LABELS: Record<ReviewCheck, string> = {
  vision: "Vision",
  goals: "Major goals and reality check",
  actions: "Priority actions",
  assessments: "Resource assessments",
};

const titles = (actions: Action[]) => actions.map((action) => action.title).join("; ");

/**
 * One annual review on paper (docs/annual-review.md, Decision 9) — the
 * template has no such page, so it prints only when there's a review.
 */
export function ReviewPrint({
  review,
  actions,
  photos,
  notes,
}: {
  review: AnnualReview;
  actions: Action[];
  photos: Photo[];
  notes: FieldNote[];
}) {
  const glance = yearAtAGlance(review.year, actions, photos, notes);
  const focus = review.focusActionIds.flatMap((id) => actions.filter((action) => action.id === id));
  const visited = [...new Map(glance.visits.map(({ action }) => [action.id, action])).values()];
  return (
    <>
      <dl className="space-y-2">
        <PrintField label="Date reviewed">{review.reviewedOn ? formatPlanDate(review.reviewedOn) : undefined}</PrintField>
        {review.fullUpdate && <PrintField label="Five-year update">Yes — the plan was updated in full</PrintField>}
      </dl>

      <div>
        <PrintHeading>{review.year} at a glance</PrintHeading>
        <dl className="mt-2 space-y-1 font-serif text-sm">
          <Line label="Projects finished">
            {glance.finished.length
              ? `${titles(glance.finished)} — spent ${dollars(glance.spent)}${glance.budgeted !== null ? ` against budgets of ${dollars(glance.budgeted)}` : ""}`
              : "None"}
          </Line>
          <Line label="Projects started">{glance.started.length ? titles(glance.started) : "None"}</Line>
          <Line label="Still in progress">{glance.inProgress.length ? titles(glance.inProgress) : "None"}</Line>
          <Line label="Monitoring visits">{glance.visits.length ? `${glance.visits.length} — ${titles(visited)}` : "None"}</Line>
          <Line label="Photos taken">{String(glance.photosTaken || "None")}</Line>
          <Line label="Field notes">{glance.notes.length ? `${glance.notes.length} — printed with Field notes` : "None"}</Line>
          {glance.maintenance.length > 0 && (
            <Line label="Maintenance needed">
              <ul className="list-disc pl-4">
                {glance.maintenance.map(({ action, visit }) => (
                  <li key={visit.id} className="whitespace-pre-line">
                    {visit.followUp} <span className="font-sans text-xs">({action.title})</span>
                  </li>
                ))}
              </ul>
            </Line>
          )}
        </dl>
      </div>

      <div>
        <PrintHeading>How did the year go?</PrintHeading>
        <div className="mt-1">
          <PrintRichText html={review.lookingBack} lines={4} />
        </div>
      </div>
      <div>
        <PrintHeading>What's changed?</PrintHeading>
        <div className="mt-1">
          <PrintRichText html={review.changes} lines={4} />
        </div>
      </div>

      <div>
        <PrintHeading>Plan looked over</PrintHeading>
        <p className="mt-1 font-serif text-sm">
          {review.checked.length ? review.checked.map((check) => CHECK_LABELS[check]).join(", ") : "—"}
        </p>
      </div>

      <div>
        <PrintHeading>Focus for {review.year + 1}</PrintHeading>
        {focus.length === 0 ? (
          <p className="mt-1 font-serif text-sm">—</p>
        ) : (
          <ul className="mt-1 list-disc pl-6 font-serif text-sm">
            {focus.map((action) => (
              <li key={action.id}>
                {action.title}
                {actionDates(action) && <span className="font-sans text-xs"> ({actionDates(action)})</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <PrintHeading>Notes for the year ahead</PrintHeading>
        <div className="mt-1">
          <PrintRichText html={review.ahead} lines={4} />
        </div>
      </div>
    </>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-x-3 break-inside-avoid">
      <dt className="font-sans text-xs font-medium">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
