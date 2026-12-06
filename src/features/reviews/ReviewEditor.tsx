import { LEAVE_WITHOUT_ASKING } from "@/components/useUnsavedChanges";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { PlanDateInput } from "@/components/PlanDateInput";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { ACTION_STATUS_LABELS } from "@/features/actions/actionLinks";
import { actionDates, dollars } from "@/features/actions/actionText";
import { planDateError } from "@/features/actions/monitoring";
import { newAction, type Action } from "@/lib/schema/actions";
import type { FieldNote } from "@/lib/schema/notes";
import type { Photo } from "@/lib/schema/photo";
import type { AnnualReview, ReviewCheck } from "@/lib/schema/reviews";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { fiveYearUpdateDue, openActions, yearAtAGlance } from "./reviewRules";
import { YearAtAGlanceView } from "./YearAtAGlanceView";

interface ReviewEditorProps {
  adapter: StorageAdapter;
  /** The saved review, or a new one not yet saved. Read once. */
  initial: AnnualReview;
  reviews: AnnualReview[];
  actions: Action[];
  photos: Photo[];
  notes: FieldNote[];
  startYear: number | null;
  /** When each section was last saved (ISO), for *Your plan still fits?*; `null` if never. */
  lastSaved: Record<ReviewCheck, string | null>;
}

const CHECKS: { id: ReviewCheck; label: string; to: string }[] = [
  { id: "vision", label: "Vision", to: "/vision" },
  { id: "goals", label: "Major goals and reality check", to: "/goals" },
  { id: "actions", label: "Priority actions", to: "/actions" },
  { id: "assessments", label: "Resource assessments", to: "/assessments" },
];

const fieldLabel = "text-sm font-medium text-foreground";
const partHeading = "heading-2";

function savedOn(iso: string | null): string {
  return iso ? `last saved ${new Date(iso).toLocaleDateString(undefined, { dateStyle: "long" })}` : "not started";
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * One year's annual review (docs/annual-review.md): the year at a glance,
 * looking back, whether the plan still fits, and the year ahead. EM 9335:
 * "Review it once a year to schedule activities and chart your progress."
 */
export function ReviewEditor({ adapter, initial, reviews, actions, photos, notes, startYear, lastSaved }: ReviewEditorProps) {
  const navigate = useNavigate();
  const saveReviews = usePlanStore((state) => state.saveReviews);
  const saveActions = usePlanStore((state) => state.saveActions);
  const saveStatus = usePlanStore((state) => state.saves.reviews.status);
  const saveError = usePlanStore((state) => state.saves.reviews.error);
  const [draft, setDraft] = useState<AnnualReview>(initial);
  const saved = reviews.find((review) => review.id === draft.id) ?? null;
  const [isSaving, setIsSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const year = draft.year;
  const dateError = planDateError(draft.reviewedOn);
  const isDirty = !saved || JSON.stringify({ ...draft, updatedAt: "" }) !== JSON.stringify({ ...saved, updatedAt: "" });
  const glance = yearAtAGlance(year, actions, photos, notes);
  const open = openActions(actions);
  const fiveYear = fiveYearUpdateDue(year, startYear, reviews);
  const set = <K extends keyof AnnualReview>(key: K, value: AnnualReview[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const toggle = <T extends string>(list: T[], item: T, on: boolean) => (on ? [...list, item] : list.filter((x) => x !== item));

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (dateError) return;
    setIsSaving(true);
    const review = { ...draft, updatedAt: new Date().toISOString() };
    const ok = await saveReviews(adapter, [...reviews.filter((r) => r.id !== review.id), review]);
    setIsSaving(false);
    if (ok) setDraft(review);
  }

  async function handleDelete() {
    if (await saveReviews(adapter, reviews.filter((r) => r.id !== draft.id))) void navigate("/review", LEAVE_WITHOUT_ASKING);
  }

  async function makeAction(text: string) {
    setActionError(null);
    const ok = await saveActions(adapter, [...actions, newAction(text.trim())]);
    if (!ok) setActionError(`${usePlanStore.getState().saves.actions.error?.message ?? "Couldn't add the action."} Try again.`);
  }

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col gap-8">
      <div>
        <p className="text-sm">
          <Link to="/review" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Annual review
          </Link>
        </p>
        <h1 className="mt-1 heading-1">Review of {year}</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Once a year, look back at what got done, check that your plan still fits, and choose what to work on
          next. Your plan can change — it's meant to be used, not to sit on a shelf.
        </p>
      </div>

      <fieldset className="grid max-w-md gap-1">
        <legend className={`${fieldLabel} mb-1`}>Date reviewed</legend>
        <PlanDateInput
          id="review-date"
          value={draft.reviewedOn}
          onChange={(date) => set("reviewedOn", date)}
          invalid={!!dateError}
          describedBy={dateError ? "review-date-error" : undefined}
        />
        {dateError && (
          <p id="review-date-error" role="alert" className="text-sm text-destructive">
            {dateError}
          </p>
        )}
      </fieldset>

      {(fiveYear || draft.fullUpdate) && (
        <section aria-labelledby="five-year-heading" className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
          <h2 id="five-year-heading" className={fieldLabel}>
            Five-year update
          </h2>
          {fiveYear && (
            <p className="max-w-prose text-sm text-muted-foreground">
              It's been five years since you made your plan. Consider a fuller update: revisit your{" "}
              <Link to="/vision" className="text-foreground underline underline-offset-2">
                vision
              </Link>
              , redo your{" "}
              <Link to="/assessments" className="text-foreground underline underline-offset-2">
                resource assessments
              </Link>
              , and set new{" "}
              <Link to="/goals" className="text-foreground underline underline-offset-2">
                goals
              </Link>
              .
            </p>
          )}
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={draft.fullUpdate}
              onChange={(event) => set("fullUpdate", event.target.checked)}
            />
            This was a five-year update
          </label>
        </section>
      )}

      <section aria-labelledby="glance-heading" className="flex flex-col gap-4 border-t border-border pt-6">
        <div>
          <h2 id="glance-heading" className={partHeading}>
            {year} at a glance
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">From your project record, monitoring log, photos and field notes.</p>
        </div>
        <YearAtAGlanceView glance={glance} />
        <section aria-labelledby="maintenance-heading" className="flex flex-col gap-2">
          <h3 id="maintenance-heading" className={fieldLabel}>
            Maintenance needed
          </h3>
          {glance.maintenance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No maintenance noted on this year's monitoring visits.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {glance.maintenance.map(({ action, visit }) => {
                const made = actions.some((other) => sameTitle(other.title, visit.followUp));
                return (
                  <li key={visit.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      <span className="whitespace-pre-line">{visit.followUp}</span>{" "}
                      <span className="text-muted-foreground">—</span>{" "}
                      <Link
                        to={`/actions/${action.id}`}
                        className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      >
                        {action.title}
                      </Link>
                    </span>
                    {made ? (
                      <span className="text-xs text-muted-foreground">Made into an action</span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Make it an action: ${visit.followUp}`}
                        onClick={() => void makeAction(visit.followUp)}
                      >
                        Make it an action
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
        </section>
      </section>

      <section aria-labelledby="looking-back-heading" className="flex flex-col gap-4 border-t border-border pt-6">
        <h2 id="looking-back-heading" className={partHeading}>
          Looking back
        </h2>
        <div className="flex flex-col gap-2">
          <h3 id="review-back-label" className={fieldLabel}>
            How did the year go?
          </h3>
          <p id="review-back-hint" className="max-w-prose text-sm text-muted-foreground">
            What got done, what didn't and why, and what surprised you.
          </p>
          <RichTextEditor
            id="review-back"
            ariaLabelledBy="review-back-label"
            ariaDescribedBy="review-back-hint"
            size="short"
            initialContent={initial.lookingBack}
            onChange={(lookingBack) => setDraft((d) => ({ ...d, lookingBack }))}
          />
        </div>
        <div className="flex flex-col gap-2">
          <h3 id="review-changes-label" className={fieldLabel}>
            What's changed?
          </h3>
          <p id="review-changes-hint" className="max-w-prose text-sm text-muted-foreground">
            On the land, in your life, in your circumstances.
          </p>
          <RichTextEditor
            id="review-changes"
            ariaLabelledBy="review-changes-label"
            ariaDescribedBy="review-changes-hint"
            size="short"
            initialContent={initial.changes}
            onChange={(changes) => setDraft((d) => ({ ...d, changes }))}
          />
        </div>
      </section>

      <fieldset className="flex flex-col gap-3 border-t border-border pt-6">
        <legend className={`${partHeading} float-left mb-1 w-full`}>Your plan still fits?</legend>
        <p className="max-w-prose text-sm text-muted-foreground">
          Look over each part of your plan and change what no longer fits. Tick each one once you have.
        </p>
        {CHECKS.map((check) => (
          <div key={check.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={draft.checked.includes(check.id)}
                onChange={(event) => set("checked", toggle(draft.checked, check.id, event.target.checked))}
              />
              {check.label}
            </label>
            <span className="text-muted-foreground">
              {savedOn(lastSaved[check.id])} ·{" "}
              <Link to={check.to} className="underline underline-offset-2 hover:text-foreground">
                Open {check.label.toLowerCase()}
              </Link>
            </span>
          </div>
        ))}
      </fieldset>

      <section aria-labelledby="ahead-heading" className="flex flex-col gap-4 border-t border-border pt-6">
        <h2 id="ahead-heading" className={partHeading}>
          Looking ahead to {year + 1}
        </h2>
        <fieldset className="flex flex-col gap-2">
          <legend className={`${fieldLabel} mb-1`}>Focus for {year + 1}</legend>
          {open.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No actions still to do —{" "}
              <Link to="/actions" className="text-foreground underline underline-offset-2">
                add one on Priority actions
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="max-w-prose text-sm text-muted-foreground">
                Tick the actions you'll work on. Change their dates on each action's page.
              </p>
              {open.map((action) => (
                <div key={action.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <label className="flex items-center gap-2 text-foreground">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={draft.focusActionIds.includes(action.id)}
                      onChange={(event) => set("focusActionIds", toggle(draft.focusActionIds, action.id, event.target.checked))}
                    />
                    {action.title}
                  </label>
                  <span className="text-muted-foreground">
                    {[ACTION_STATUS_LABELS[action.status], actionDates(action), action.budget !== null ? dollars(action.budget) : ""]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    ·{" "}
                    <Link to={`/actions/${action.id}`} className="underline underline-offset-2 hover:text-foreground">
                      Open
                    </Link>
                  </span>
                </div>
              ))}
            </>
          )}
        </fieldset>
        <div className="flex flex-col gap-2">
          <h3 id="review-ahead-label" className={fieldLabel}>
            Notes for the year ahead
          </h3>
          <RichTextEditor
            id="review-ahead"
            ariaLabelledBy="review-ahead-label"
            size="short"
            initialContent={initial.ahead}
            onChange={(ahead) => setDraft((d) => ({ ...d, ahead }))}
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!isDirty || isSaving || !!dateError}>
            {isSaving ? "Saving review…" : "Save review"}
          </Button>
          <SaveStatus isDirty={isDirty} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save this review." />
        </div>
        {saved &&
          (confirmingDelete ? (
            <div className="flex items-center gap-2 text-sm">
              <span>Delete the review of {year}?</span>
              <Button type="button" variant="destructive" size="sm" onClick={handleDelete}>
                Yes, delete it
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)}>
              Delete review
            </Button>
          ))}
      </div>
    </form>
  );
}
