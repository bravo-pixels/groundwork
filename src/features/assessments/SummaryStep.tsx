import { useState } from "react";
import { Link } from "react-router";
import { PlanDateInput } from "@/components/PlanDateInput";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import type { Assessment } from "@/lib/schema/assessment";
import type { AssessmentGuideline, GuidelineId, RecordsSection } from "@/lib/schema/assessmentGuideline";
import { PlanDateSchema } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { bySection, concernsFrom, hasFrom, healthyFrom, notSureFrom, practicesToFollowUp, type RowRef } from "./derive";
import { ANSWER_LABELS, CONDITION_LABELS } from "./labels";
import { ListEditor } from "./ListEditor";
import { itemFrom, withoutBlanks } from "./listItems";
import { ExtraSummaryBox } from "./ExtraSummaryBox";
import { Suggestions } from "./Suggestions";
import { ACTION_STATUS_LABELS, actionForFollowUp, goalForAssessmentGoal } from "@/features/actions/actionLinks";
import { SectionAttachments } from "@/features/attachments/SectionAttachments";
import { NotesHere } from "@/features/notes/NotesHere";
import { SectionPhotos } from "@/features/photos/SectionPhotos";
import { place } from "@/lib/schema/photo";
import { LearnMore } from "@/features/help/LearnMore";

type Summary = Assessment["summary"];

interface SummaryStepProps {
  adapter: StorageAdapter;
  guidelineId: GuidelineId;
  guideline: AssessmentGuideline;
  /** The saved assessment — read once. */
  initial: Assessment;
}

/**
 * The plan template's summary for this guideline (pp. 6–9): goals for the
 * resource, main findings, potential follow-up actions — the last also
 * being the guideline's own "Results" page — and the date assessed. What
 * the worksheets and review turned up is shown alongside each box.
 */
export function SummaryStep({ adapter, guidelineId, guideline, initial }: SummaryStepProps) {
  const saveAssessment = usePlanStore((state) => state.saveAssessment);
  const saveStatus = usePlanStore((state) => state.saves.assessment.status);
  const saveError = usePlanStore((state) => state.saves.assessment.error);
  const saved = usePlanStore((state) => state.assessments?.[guidelineId]) ?? initial;
  const majorGoals = usePlanStore((state) => state.goals?.goals) ?? [];
  const actions = usePlanStore((state) => state.actions?.actions) ?? [];

  const [summary, setSummary] = useState<Summary>(initial.summary);
  const [assessedOn, setAssessedOn] = useState(initial.assessedOn);
  const [isSaving, setIsSaving] = useState(false);

  const tidy = (s: Summary): Summary => ({ ...s, goals: withoutBlanks(s.goals), followUps: withoutBlanks(s.followUps) });
  const isDirty =
    JSON.stringify(tidy(summary)) !== JSON.stringify(saved.summary) ||
    JSON.stringify(assessedOn) !== JSON.stringify(saved.assessedOn);
  const dateCheck = assessedOn === null ? null : PlanDateSchema.safeParse(assessedOn);
  const dateError = dateCheck && !dateCheck.success ? dateCheck.error.issues[0]?.message : undefined;

  const { review } = saved;
  const asks = guideline.review;
  // Where the guideline's review asks for concerns or healthy conditions, show
  // what the user listed there; otherwise (Soil has no review) what the
  // worksheet's answers read as, grouped under their sections — Water's
  // "Are facilities accessible?" means nothing without its system.
  const concernGroups = asks?.concerns
    ? [{ section: "", labels: review.concerns.map((c) => c.text) }].filter((g) => g.labels.length)
    : bySection(concernsFrom(guideline, saved.answers));
  const healthyGroups = asks?.healthy
    ? [{ section: "", labels: review.healthy.map((h) => h.text) }].filter((g) => g.labels.length)
    : bySection(healthyFrom(guideline, saved.answers));
  const practices = practicesToFollowUp(guideline, saved.answers);
  // Only guidelines with a practices worksheet (not Economics) offer "Need to do" and "Consider".
  const hasPractices = guideline.worksheets.some((w) =>
    w.sections.some((section) => section.kind === "checklist" && section.scale === "practice"),
  );
  // Concerns can become follow-ups too — from the review (keyed by the
  // concern's own id) or, with no review, straight from the worksheet. A
  // worksheet concern already taken into a system's actions is offered there.
  const takenIntoSystems = new Set(
    Object.values(review.systems).flatMap((system) => system.actions.flatMap((action) => action.from ?? [])),
  );
  const concernRows: RowRef[] = asks?.concerns
    ? review.concerns.map((concern) => ({ id: `concern:${concern.id}`, label: concern.text, section: "Your review" }))
    : concernsFrom(guideline, saved.answers).filter((row) => !takenIntoSystems.has(row.id));
  // Each system's actions (Water Systems) can become follow-ups too.
  const systemActionRows: RowRef[] = (asks?.systems?.systems ?? []).flatMap((system) =>
    (review.systems[system.id]?.actions ?? []).map((action) => ({
      id: `system-action:${action.id}`,
      label: action.text,
      section: system.title,
    })),
  );
  const ratedSystems = (asks?.systems?.systems ?? []).flatMap((system) => {
    const condition = review.systems[system.id]?.condition;
    return condition ? [`${system.title}: ${CONDITION_LABELS[condition].toLowerCase()}`] : [];
  });
  // "Not sure" rows, where the Results prompt asks for them (Wildfire) —
  // each a thing to find out.
  const notSureRows: RowRef[] = guideline.results.suggestNotSure
    ? notSureFrom(guideline, saved.answers).map((row) => ({ ...row, id: `not-sure:${row.id}` }))
    : [];
  const closingPrompts = guideline.worksheets.flatMap((w, i) =>
    w.closingPrompt ? [{ worksheet: `Worksheet ${i + 1}`, prompt: w.closingPrompt }] : [],
  );
  // The guideline's example goals (Economics, p. 8), each addable once.
  const exampleGoals: RowRef[] = (guideline.goalPrompts?.examples ?? []).map((text, i) => ({
    id: `example-goal:${i}`,
    label: text,
    section: "",
  }));

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (dateError) return;
    setIsSaving(true);
    const ok = await saveAssessment(adapter, guidelineId, { summary: tidy(summary), assessedOn });
    setIsSaving(false);
    if (ok) setSummary(tidy(summary));
  }

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col gap-8">
      <div>
        <h2 className="heading-2">Summary for your plan</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          The {guideline.shortTitle.toLowerCase()} page of your plan: your goals for this resource, what the
          assessment found, and what you might do next.
          <LearnMore topic="assessments" />
        </p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-base font-medium">Date assessed</legend>
        <PlanDateInput
          id="assessed-on"
          value={assessedOn}
          onChange={setAssessedOn}
          invalid={!!dateError}
          describedBy={dateError ? "assessed-on-error" : undefined}
        />
        {dateError && (
          <p id="assessed-on-error" role="alert" className="text-sm text-destructive">
            {dateError}
          </p>
        )}
      </fieldset>

      <section className="flex flex-col gap-3" aria-labelledby="summary-goals">
        <h3 id="summary-goals" className="heading-3">
          Goals for this resource
        </h3>
        {guideline.goalPrompts ? (
          <div className="max-w-prose text-sm text-muted-foreground">
            <p>Questions to think about:</p>
            <ul className="mt-1 list-disc pl-5">
              {guideline.goalPrompts.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="max-w-prose text-sm text-muted-foreground">
            What do you want for this part of your land? For example: support a diverse mix of native wildlife, or
            keep invasive species out of the pond.
          </p>
        )}
        <ListEditor
          items={summary.goals}
          onChange={(goals) => setSummary({ ...summary, goals })}
          itemLabel="Goal"
          addLabel="Add a goal"
          emptyText="No goals listed yet."
          numbered
          extra={(item) =>
            goalForAssessmentGoal(majorGoals, guidelineId, item.id) && (
              <p className="text-xs text-muted-foreground">
                One of your{" "}
                <Link to="/goals" className="underline underline-offset-2 hover:text-foreground">
                  major goals
                </Link>
              </p>
            )
          }
        />
        {exampleGoals.length > 0 && (
          <Suggestions
            title="Example goals from the guideline"
            rows={exampleGoals}
            emptyText=""
            isAdded={(row) => hasFrom(summary.goals, row.id)}
            addLabel="Add as a goal"
            onAdd={(row) => setSummary({ ...summary, goals: [...summary.goals, itemFrom(row.id, row.label)] })}
          />
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="summary-findings">
        <h3 id="summary-findings" className="heading-3">
          Main findings
        </h3>
        <p id="summary-findings-prompt" className="max-w-prose text-sm text-muted-foreground">
          Summarize the main findings of the assessment: resource concerns, healthy conditions, other results.
        </p>
        <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground">
          <p className="text-xs text-muted-foreground">{asks ? "From your review and worksheet" : "From your worksheet"}</p>
          <dl className="mt-1 grid gap-2">
            {asks?.overallCondition && (
              <div>
                <dt className="text-xs text-muted-foreground">Overall condition</dt>
                <dd>{review.overallCondition ? CONDITION_LABELS[review.overallCondition] : "Not rated yet"}</dd>
              </div>
            )}
            {asks?.systems && (
              <div>
                <dt className="text-xs text-muted-foreground">Condition of your systems</dt>
                <dd>{ratedSystems.length ? ratedSystems.join("; ") : "Not rated yet"}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-muted-foreground">Areas of concern</dt>
              <dd>
                {concernGroups.length
                  ? concernGroups.map((group) => (
                      <p key={group.section}>
                        {group.section && <span className="text-muted-foreground">{group.section}: </span>}
                        {group.labels.join("; ")}
                      </p>
                    ))
                  : "None found yet"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Healthy conditions</dt>
              <dd>
                {healthyGroups.length
                  ? healthyGroups.map((group) => (
                      <p key={group.section}>
                        {group.section && <span className="text-muted-foreground">{group.section}: </span>}
                        {group.labels.join("; ")}
                      </p>
                    ))
                  : "None found yet"}
              </dd>
            </div>
          </dl>
        </div>
        <RichTextEditor
          id="summary-findings-editor"
          ariaLabelledBy="summary-findings"
          ariaDescribedBy="summary-findings-prompt"
          size="short"
          initialContent={initial.summary.findings}
          onChange={(findings) => setSummary((current) => ({ ...current, findings }))}
        />
        <SectionPhotos
          adapter={adapter}
          place={place.assessment(guidelineId)}
          hint="What you saw: a concern worth fixing, a healthy stand, the starting point for a project."
        />
        <NotesHere at={place.assessment(guidelineId)} />
        <SectionAttachments adapter={adapter} place={place.assessment(guidelineId)} placeName="this assessment" />
      </section>

      {guideline.summaryBoxes.map((box) => (
        <ExtraSummaryBox
          key={box.id}
          box={box}
          records={box.showsRecordsFrom ? (saved.records[box.showsRecordsFrom] ?? []) : null}
          recordsSection={
            box.showsRecordsFrom
              ? guideline.worksheets
                  .flatMap((w) => w.sections)
                  .find((section): section is RecordsSection => section.id === box.showsRecordsFrom && section.kind === "records")
              : undefined
          }
          initialContent={initial.summary.extra[box.id] ?? ""}
          onChange={(html) => setSummary((current) => ({ ...current, extra: { ...current.extra, [box.id]: html } }))}
        />
      ))}

      <section className="flex flex-col gap-3" aria-labelledby="summary-follow-ups">
        <h3 id="summary-follow-ups" className="heading-3">
          Potential follow-up actions
        </h3>
        <p className="max-w-prose text-sm text-muted-foreground">{guideline.results.prompt}</p>
        {closingPrompts.map((c) => (
          <p key={c.worksheet} className="max-w-prose text-sm text-muted-foreground">
            {c.worksheet} also asks: {c.prompt} List them here too.
          </p>
        ))}
        <ListEditor
          items={summary.followUps}
          onChange={(followUps) => setSummary({ ...summary, followUps })}
          itemLabel="Follow-up action"
          addLabel="Add a follow-up action"
          emptyText="No follow-up actions yet."
          numbered
          extra={(item) => {
            // Completion lives on the action, never on the follow-up (docs/assessments.md).
            const action = actionForFollowUp(actions, guidelineId, item.id);
            return (
              action && (
                <p className="text-xs text-muted-foreground">
                  Priority action:{" "}
                  <Link to={`/actions/${action.id}`} className="underline underline-offset-2 hover:text-foreground">
                    {action.title}
                  </Link>{" "}
                  · {ACTION_STATUS_LABELS[action.status].toLowerCase()}
                </p>
              )
            );
          }}
        />
        {hasPractices && (
          <Suggestions
            title="Practices you marked “Need to do” or “Consider”"
            rows={practices}
            emptyText="None yet — mark practices on the management worksheet first."
            isAdded={(row) => hasFrom(summary.followUps, row.id)}
            addLabel="Add as a follow-up"
            describe={(row) => ANSWER_LABELS[(row as RowRef & { value: string }).value]?.toLowerCase() ?? ""}
            onAdd={(row) => setSummary({ ...summary, followUps: [...summary.followUps, itemFrom(row.id, row.label)] })}
          />
        )}
        {systemActionRows.length > 0 && (
          <Suggestions
            title="Actions from your review"
            rows={systemActionRows}
            emptyText=""
            isAdded={(row) => hasFrom(summary.followUps, row.id)}
            addLabel="Add as a follow-up"
            onAdd={(row) =>
              setSummary({ ...summary, followUps: [...summary.followUps, itemFrom(row.id, row.label)] })
            }
          />
        )}
        {concernRows.length > 0 && (
          <Suggestions
            title={asks?.concerns ? "Areas of concern from your review" : "Concerns from your worksheet answers"}
            rows={concernRows}
            emptyText=""
            isAdded={(row) => hasFrom(summary.followUps, row.id)}
            addLabel="Add as a follow-up"
            onAdd={(row) =>
              setSummary({ ...summary, followUps: [...summary.followUps, itemFrom(row.id, row.label)] })
            }
          />
        )}
        {guideline.results.suggestNotSure && (
          <Suggestions
            title="Rows you marked “Not sure”"
            rows={notSureRows}
            emptyText="None — no rows are marked “Not sure”."
            isAdded={(row) => hasFrom(summary.followUps, row.id)}
            addLabel="Add as a follow-up"
            onAdd={(row) =>
              setSummary({ ...summary, followUps: [...summary.followUps, itemFrom(row.id, `Find out: ${row.label}`)] })
            }
          />
        )}
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving summary…" : "Save summary"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your summary."
        />
      </div>
    </form>
  );
}
