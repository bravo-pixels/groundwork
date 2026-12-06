import { Fragment, useState } from "react";
import { Link } from "react-router";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { ACTION_STATUS_LABELS, actionsForGoal, assessmentGoalSuggestions, SUGGESTED_GOALS } from "@/features/actions/actionLinks";
import { ListEditor } from "@/features/assessments/ListEditor";
import { Suggestions } from "@/features/assessments/Suggestions";
import type { RowRef } from "@/features/assessments/derive";
import { VisionExcerpt } from "@/features/overview/VisionExcerpt";
import type { Action } from "@/lib/schema/actions";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { Goal, Goals } from "@/lib/schema/goals";
import { PLAN_GOALS } from "@/lib/schema/planGoalsCanon";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { LearnMore } from "@/features/help/LearnMore";

interface GoalsEditorProps {
  adapter: StorageAdapter;
  /** The saved goals — read once. */
  initial: Goals;
  visionHtml: string;
  chosen: GuidelineId[];
  assessments: Record<GuidelineId, Assessment>;
}

type Draft = Pick<Goals, "goals" | "realityCheck">;

/** Lines left blank aren't saved. */
function tidy(draft: Draft): Draft {
  return {
    ...draft,
    goals: draft.goals.map((goal) => ({ ...goal, text: goal.text.trim() })).filter((goal) => goal.text !== ""),
  };
}

/**
 * Template p. 10: three to five major goals that support the vision, drawn
 * from the assessments' goals or written fresh — and the reality check (docs/goals.md).
 */
export function GoalsEditor({ adapter, initial, visionHtml, chosen, assessments }: GoalsEditorProps) {
  const saveGoals = usePlanStore((state) => state.saveGoals);
  const saveStatus = usePlanStore((state) => state.saves.goals.status);
  const saveError = usePlanStore((state) => state.saves.goals.error);
  const saved = usePlanStore((state) => state.goals) ?? initial;
  const actions = usePlanStore((state) => state.actions?.actions) ?? [];

  const [draft, setDraft] = useState<Draft>({ goals: initial.goals, realityCheck: initial.realityCheck });
  const [isSaving, setIsSaving] = useState(false);
  const isDirty =
    JSON.stringify(tidy(draft)) !== JSON.stringify({ goals: saved.goals, realityCheck: saved.realityCheck });

  const setGoals = (goals: Goal[]) => setDraft((current) => ({ ...current, goals }));
  const addGoal = (row: RowRef) =>
    setGoals([...draft.goals, { id: crypto.randomUUID(), text: row.label, from: [row.id] }]);
  const isAdded = (row: RowRef) => draft.goals.some((goal) => goal.from.includes(row.id));

  const fromAssessments = assessmentGoalSuggestions(chosen, assessments);
  const examples: RowRef[] = PLAN_GOALS.goals.examples.map((example, i) => ({
    id: `example:${i}`,
    label: example.text,
    section: "",
  }));

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    const ok = await saveGoals(adapter, tidy(draft));
    setIsSaving(false);
    if (ok) setDraft(tidy(draft));
  }

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Major goals</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Now that you've done your assessments, it's time to prioritize. Revisit your vision, consider what
          you've learned about your property, and the goals you have for each resource.
          <LearnMore topic="assessments" />
        </p>
      </div>

      <VisionExcerpt html={visionHtml} />

      <section className="flex flex-col gap-3" aria-labelledby="goals-heading">
        <h2 id="goals-heading" className="heading-2">
          Your major goals
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{PLAN_GOALS.goals.prompt}</p>
        <ListEditor<Goal>
          items={draft.goals}
          onChange={setGoals}
          itemLabel="Major goal"
          addLabel="Add a goal"
          emptyText="No major goals yet — add one, or pick from your assessments' goals below."
          numbered
          newItem={(id) => ({ id, text: "", from: [] })}
          extra={(goal) => <GoalActions actions={actionsForGoal(actions, goal.id)} />}
        />
        {draft.goals.length > SUGGESTED_GOALS.max && (
          <p className="max-w-prose text-sm text-muted-foreground">
            The plan suggests three to five major goals — keep the ones that matter most to you. More is fine if
            you need them.
          </p>
        )}
        <Suggestions
          title="Goals from your assessments"
          rows={fromAssessments}
          emptyText="None yet — list goals on each assessment's Summary, and they'll show here."
          isAdded={isAdded}
          addLabel="Add as a major goal"
          onAdd={(row) => addGoal(row)}
        />
        <Suggestions
          title="Sample goals from From Vision to Reality (EM 9335)"
          rows={examples}
          emptyText=""
          isAdded={isAdded}
          addLabel="Add as a major goal"
          onAdd={(row) => addGoal(row)}
        />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="reality-check-heading">
        <h2 id="reality-check-heading" className="heading-2">
          Reality check
        </h2>
        <ul id="reality-check-questions" className="max-w-prose list-disc pl-5 text-sm text-muted-foreground">
          {PLAN_GOALS.realityCheck.questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
        <RichTextEditor
          id="reality-check-editor"
          ariaLabelledBy="reality-check-heading"
          ariaDescribedBy="reality-check-questions"
          size="short"
          initialContent={initial.realityCheck}
          onChange={(realityCheck) => setDraft((current) => ({ ...current, realityCheck }))}
        />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving goals…" : "Save goals"}
        </Button>
        <SaveStatus isDirty={isDirty} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your goals." />
      </div>
    </form>
  );
}

/** The actions serving a goal, each linking to its page (docs/related-items.md). Nothing when there are none. */
function GoalActions({ actions }: { actions: Action[] }) {
  if (actions.length === 0) return null;
  return (
    <p className="mt-1 text-xs text-muted-foreground">
      Actions:{" "}
      {actions.map((action, i) => (
        <Fragment key={action.id}>
          {i > 0 && " · "}
          <Link to={`/actions/${action.id}`} className="underline underline-offset-2 hover:text-foreground">
            {action.title}
          </Link>{" "}
          ({ACTION_STATUS_LABELS[action.status]})
        </Fragment>
      ))}
    </p>
  );
}
