import { useState } from "react";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { OVERALL_CONDITIONS, type Assessment } from "@/lib/schema/assessment";
import type { AssessmentGuideline, GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { concernsFrom, hasFrom, healthyFrom, notSureFrom, systemSuggestions } from "./derive";
import { CONDITION_LABELS } from "./labels";
import { ListEditor } from "./ListEditor";
import { itemFrom, withoutBlanks } from "./listItems";
import { Suggestions } from "./Suggestions";
import { SystemReview } from "./SystemReview";

type Review = Assessment["review"];

interface ReviewStepProps {
  adapter: StorageAdapter;
  guidelineId: GuidelineId;
  guideline: AssessmentGuideline;
  /** The saved assessment — read once. */
  initial: Assessment;
}

/**
 * The review after the resource worksheet — only the questions the guideline
 * asks: healthy conditions (Pastures), areas of concern (prioritized for
 * Wildlife), overall condition, each system rated on its own (Water Systems),
 * topics to investigate. The worksheet's
 * healthy conditions, concerns and "Not sure" answers are offered to pick
 * from, so nothing has to be copied over by hand.
 */
export function ReviewStep({ adapter, guidelineId, guideline, initial }: ReviewStepProps) {
  const saveAssessment = usePlanStore((state) => state.saveAssessment);
  const saveStatus = usePlanStore((state) => state.saves.assessment.status);
  const saveError = usePlanStore((state) => state.saves.assessment.error);
  const saved = usePlanStore((state) => state.assessments?.[guidelineId]) ?? initial;

  const [review, setReview] = useState<Review>(initial.review);
  const [isSaving, setIsSaving] = useState(false);

  const tidy = (r: Review): Review => ({
    ...r,
    healthy: withoutBlanks(r.healthy),
    concerns: withoutBlanks(r.concerns),
    investigate: withoutBlanks(r.investigate),
    // Kept in the paper's order; a system with no rating and no actions isn't kept.
    systems: Object.fromEntries(
      (guideline.review?.systems?.systems ?? [])
        .filter(({ id }) => r.systems[id])
        .map(({ id }) => [id, { ...r.systems[id]!, actions: withoutBlanks(r.systems[id]!.actions) }] as const)
        .filter(([, system]) => system.condition !== null || system.actions.length > 0),
    ),
  });
  const questions = guideline.review ?? { afterWorksheet: guideline.conditionsWorksheet };
  const isDirty = JSON.stringify(tidy(review)) !== JSON.stringify(saved.review);

  const healthy = healthyFrom(guideline, saved.answers);
  const concerns = concernsFrom(guideline, saved.answers);
  const notSure = notSureFrom(guideline, saved.answers);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    const ok = await saveAssessment(adapter, guidelineId, { review: tidy(review) });
    setIsSaving(false);
    if (ok) setReview(tidy(review));
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-8">
      <div>
        <h2 className="heading-2">Review</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Look back over your resource worksheet. What you write here becomes the core of the main findings in
          your plan.
        </p>
      </div>

      {questions.healthy && (
        <section className="flex flex-col gap-3" aria-labelledby="review-healthy">
          <h3 id="review-healthy" className="heading-3">
            Healthy conditions
          </h3>
          <p className="max-w-prose text-sm text-muted-foreground">{questions.healthy.prompt}</p>
          <ListEditor
            items={review.healthy}
            onChange={(healthyList) => setReview({ ...review, healthy: healthyList })}
            itemLabel="Healthy condition"
            addLabel="Add a healthy condition"
            emptyText="No healthy conditions listed yet."
          />
          <Suggestions
            title="From your worksheet answers"
            rows={healthy}
            emptyText="Nothing on the worksheet reads as a healthy condition yet. Answer it first, or add your own above."
            isAdded={(row) => hasFrom(review.healthy, row.id)}
            addLabel="Add"
            onAdd={(row) => setReview({ ...review, healthy: [...review.healthy, itemFrom(row.id, row.label)] })}
          />
        </section>
      )}

      {questions.concerns && (
        <section className="flex flex-col gap-3" aria-labelledby="review-concerns">
          <h3 id="review-concerns" className="heading-3">
            Areas of concern
          </h3>
          <p className="max-w-prose text-sm text-muted-foreground">
            {questions.concerns.prompt}
            {questions.concerns.prioritize && " Most important first."}
          </p>
          <ListEditor
            items={review.concerns}
            onChange={(concernsList) => setReview({ ...review, concerns: concernsList })}
            itemLabel="Concern"
            addLabel="Add a concern"
            emptyText="No concerns listed yet."
            numbered={questions.concerns.prioritize}
          />
          <Suggestions
            title="From your worksheet answers"
            rows={concerns}
            emptyText="Nothing on the worksheet reads as a concern yet. Answer it first, or add your own above."
            isAdded={(row) => hasFrom(review.concerns, row.id)}
            addLabel="Add"
            onAdd={(row) => setReview({ ...review, concerns: [...review.concerns, itemFrom(row.id, row.label)] })}
          />
        </section>
      )}

      {questions.overallCondition && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-base font-medium">{questions.overallCondition.prompt}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {(questions.overallCondition.choices ?? OVERALL_CONDITIONS).map((condition) => (
              <label key={condition} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="overall-condition"
                  value={condition}
                  checked={review.overallCondition === condition}
                  onChange={() => setReview({ ...review, overallCondition: condition })}
                  className="size-4 accent-primary"
                />
                {CONDITION_LABELS[condition]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {questions.systems && (
        <section className="flex flex-col gap-6" aria-labelledby="review-systems">
          <div>
            <h3 id="review-systems" className="heading-3">
              Your systems
            </h3>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">{questions.systems.prompt}</p>
          </div>
          {questions.systems.systems.map((system) => (
            <SystemReview
              key={system.id}
              system={system}
              choices={questions.systems!.choices}
              value={review.systems[system.id] ?? { condition: null, actions: [] }}
              onChange={(value) => setReview({ ...review, systems: { ...review.systems, [system.id]: value } })}
              suggestions={systemSuggestions(guideline, saved.answers, system.sections)}
            />
          ))}
        </section>
      )}

      {questions.investigate && (
        <section className="flex flex-col gap-3" aria-labelledby="review-investigate">
          <h3 id="review-investigate" className="heading-3">
            Topics to investigate
          </h3>
          <p className="max-w-prose text-sm text-muted-foreground">{questions.investigate.prompt}</p>
          <ListEditor
            items={review.investigate}
            onChange={(investigate) => setReview({ ...review, investigate })}
            itemLabel="Topic"
            addLabel="Add a topic"
            emptyText="No topics listed yet."
          />
          <Suggestions
            title="Answered “Not sure”"
            rows={notSure}
            emptyText="No worksheet items are marked “Not sure”."
            isAdded={(row) => hasFrom(review.investigate, row.id)}
            addLabel="Add"
            onAdd={(row) => setReview({ ...review, investigate: [...review.investigate, itemFrom(row.id, row.label)] })}
          />
        </section>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving review…" : "Save review"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your review."
        />
      </div>
    </form>
  );
}
