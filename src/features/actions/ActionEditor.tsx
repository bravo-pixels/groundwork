import { LEAVE_WITHOUT_ASKING } from "@/components/useUnsavedChanges";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { PlanDateInput } from "@/components/PlanDateInput";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Textarea } from "@/components/ui/textarea";
import { ListEditor } from "@/features/assessments/ListEditor";
import { ACTION_STATUSES, type Action, type ActionReminder, type ActionStep } from "@/lib/schema/actions";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { Goal } from "@/lib/schema/goals";
import { guideline } from "@/lib/schema/guidelines";
import { PLAN_GOALS } from "@/lib/schema/planGoalsCanon";
import type { Zone } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { ACTION_STATUS_LABELS } from "./actionLinks";
import { SectionAttachments } from "@/features/attachments/SectionAttachments";
import { place } from "@/lib/schema/photo";
import { ActionContacts } from "./ActionContacts";
import { ActionMonitoring } from "./ActionMonitoring";
import { SELECT_CLASS } from "./actionText";
import { planDateError, tidyMonitoring } from "./monitoring";

interface ActionEditorProps {
  adapter: StorageAdapter;
  /** The saved action — read once. */
  initial: Action;
  actions: Action[];
  goals: Goal[];
  zones: Zone[];
  assessments: Record<GuidelineId, Assessment>;
}

/** Steps left blank aren't saved; a budget typed as text becomes a number. */
function tidy(action: Action): Action {
  return {
    ...action,
    title: action.title.trim(),
    who: action.who.trim(),
    steps: action.steps.map((step) => ({ ...step, text: step.text.trim() })).filter((step) => step.text !== ""),
    completion: { ...action.completion, notes: action.completion.notes.trim() },
    monitoring: tidyMonitoring(action.monitoring),
    // A reminder needs its date (docs/reminders.md).
    remind: action.remind.filter((which) => (which === "start" ? action.startDate : action.targetEndDate) !== null),
  };
}

const dateError = planDateError;

const fieldLabel = "text-sm font-medium text-foreground";

/** A dollar amount as typed: `null` when blank, `NaN` when it isn't a number. */
function amountOf(text: string): number | null {
  return text.trim() === "" ? null : Number(text);
}

function amountError(amount: number | null): string | undefined {
  return amount !== null && (!Number.isFinite(amount) || amount < 0) ? "Enter an amount in dollars, like 750." : undefined;
}

/**
 * One action's plan (template p. 12): what will be done, its steps, dates,
 * who and what it takes, the goals it serves and the zones it's in — and the
 * follow-ups it was made from; then its record (p. 13) and its monitoring
 * (pp. 14–15) — docs/goals.md.
 */
export function ActionEditor({ adapter, initial, actions, goals, zones, assessments }: ActionEditorProps) {
  const navigate = useNavigate();
  const saveActions = usePlanStore((state) => state.saveActions);
  const saveStatus = usePlanStore((state) => state.saves.actions.status);
  const saveError = usePlanStore((state) => state.saves.actions.error);
  const saved = actions.find((action) => action.id === initial.id) ?? initial;

  const [draft, setDraft] = useState<Action>(initial);
  const [budgetText, setBudgetText] = useState(initial.budget === null ? "" : String(initial.budget));
  const [costText, setCostText] = useState(initial.completion.cost === null ? "" : String(initial.completion.cost));
  // The date input keeps what's typed; choosing Done fills it in afresh.
  const [finishedKey, setFinishedKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const budget = amountOf(budgetText);
  const budgetError = amountError(budget);
  const cost = amountOf(costText);
  const costError = amountError(cost);
  const titleError = draft.title.trim() === "" ? "Give the action a name." : undefined;
  const startError = dateError(draft.startDate);
  const endError = dateError(draft.targetEndDate);
  const finishedError = dateError(draft.completion.endDate);
  const visitError = draft.monitoring.log.some((visit) => planDateError(visit.date));
  const invalid = !!(
    titleError ||
    budgetError ||
    startError ||
    endError ||
    costError ||
    finishedError ||
    visitError
  );

  const current = tidy({
    ...draft,
    budget: budgetError ? saved.budget : budget,
    completion: { ...draft.completion, cost: costError ? saved.completion.cost : cost },
  });
  // Saving stamps updatedAt, so it's left out of the comparison.
  const isDirty = JSON.stringify({ ...current, updatedAt: "" }) !== JSON.stringify({ ...saved, updatedAt: "" });

  const set = <K extends keyof Action>(key: K, value: Action[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setCompletion = (changes: Partial<Action["completion"]>) =>
    setDraft((d) => ({ ...d, completion: { ...d.completion, ...changes } }));
  // Choosing Done fills in Finished with this month, unless it has a date already. Leaving
  // Done keeps Finished, cost and notes, only hidden (docs/goals.md, *A shorter record*).
  const setStatus = (status: Action["status"]) => {
    const fill = status === "done" && draft.completion.endDate === null;
    const now = new Date();
    setDraft((d) => ({
      ...d,
      status,
      completion: fill ? { ...d.completion, endDate: { year: now.getFullYear(), month: now.getMonth() + 1 } } : d.completion,
    }));
    if (fill) setFinishedKey((k) => k + 1);
  };
  const remindCheckbox = (which: ActionReminder, label: string, date: Action["startDate"]) => (
    <span className="mt-1 flex items-center gap-2">
      <input
        id={`action-remind-${which}`}
        type="checkbox"
        className="size-4 accent-primary disabled:opacity-50"
        disabled={date === null}
        checked={date !== null && draft.remind.includes(which)}
        onChange={(event) =>
          set("remind", event.target.checked ? [...draft.remind.filter((w) => w !== which), which] : draft.remind.filter((w) => w !== which))
        }
      />
      <label htmlFor={`action-remind-${which}`} className={`text-sm ${date === null ? "text-muted-foreground" : "text-foreground"}`}>
        {label}
      </label>
    </span>
  );
  const toggle = (key: "goalIds" | "zoneIds", id: string, on: boolean) =>
    set(key, on ? [...draft[key], id] : draft[key].filter((other) => other !== id));

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (invalid) return;
    setIsSaving(true);
    const action = { ...current, updatedAt: new Date().toISOString() };
    const next = actions.map((a) => (a.id === action.id ? action : a));
    const ok = await saveActions(adapter, next);
    setIsSaving(false);
    if (ok) setDraft(action);
  }

  async function handleDelete() {
    if (await saveActions(adapter, actions.filter((a) => a.id !== initial.id))) void navigate("/actions", LEAVE_WITHOUT_ASKING);
  }

  const followUpText = (assessment: GuidelineId, followUpId: string) =>
    assessments[assessment].summary.followUps.find((item) => item.id === followUpId)?.text;

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col gap-8">
      <div>
        <p className="text-sm">
          <Link to="/actions" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Priority actions
          </Link>
        </p>
        <h1 className="mt-1 heading-1">{saved.title}</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          The priority action plan for this action: describe what will be done, add
          a start and completion date, who will do the work, and the resources it needs.
        </p>
      </div>

      <div className="grid gap-4">
        <div className="grid gap-1">
          <label htmlFor="action-title" className={fieldLabel}>
            Priority action or objective
          </label>
          <WrappingInput
            id="action-title"
            value={draft.title}
            aria-invalid={!!titleError}
            aria-describedby={titleError ? "action-title-error" : undefined}
            onChange={(event) => set("title", event.target.value)}
          />
          {titleError && (
            <p id="action-title-error" role="alert" className="text-sm text-destructive">
              {titleError}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <label htmlFor="action-status" className="text-sm text-foreground">
              Status
            </label>
            <select
              id="action-status"
              className={SELECT_CLASS}
              value={draft.status}
              onChange={(event) => setStatus(event.target.value as Action["status"])}
            >
              {ACTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ACTION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {draft.status === "done" && (
          <section className="grid gap-4" aria-label="For your project record">
            <p className="max-w-prose text-sm text-muted-foreground">
              For your project record. If the work began on another date than planned, change the start date below.
            </p>
            <fieldset className="grid gap-1">
              <legend className={`${fieldLabel} mb-1`}>Finished</legend>
              <PlanDateInput
                key={`finished-${finishedKey}`}
                id="action-finished"
                value={draft.completion.endDate}
                onChange={(date) => setCompletion({ endDate: date })}
                invalid={!!finishedError}
                describedBy={finishedError ? "action-finished-error" : undefined}
              />
              {finishedError && (
                <p id="action-finished-error" role="alert" className="text-sm text-destructive">
                  {finishedError}
                </p>
              )}
            </fieldset>
            <div className="grid max-w-48 gap-1">
              <label htmlFor="action-cost" className={fieldLabel}>
                Cost ($)
              </label>
              <Input
                id="action-cost"
                type="number"
                min={0}
                step="any"
                value={costText}
                aria-invalid={!!costError}
                aria-describedby={costError ? "action-cost-error" : undefined}
                onChange={(event) => setCostText(event.target.value)}
              />
              {costError && (
                <p id="action-cost-error" role="alert" className="text-sm text-destructive">
                  {costError}
                </p>
              )}
            </div>
            <div className="grid gap-1">
              <label htmlFor="action-record-notes" className={fieldLabel}>
                Notes
              </label>
              <Textarea
                id="action-record-notes"
                rows={3}
                value={draft.completion.notes}
                onChange={(event) => setCompletion({ notes: event.target.value })}
              />
            </div>
          </section>
        )}
      </div>

      <section className="flex flex-col gap-2" aria-labelledby="action-description-label">
        <h2 id="action-description-label" className={fieldLabel}>
          Project description — specifically, what will be done?
        </h2>
        <p id="action-description-hint" className="max-w-prose text-sm text-muted-foreground">
          {PLAN_GOALS.priorityActions.smart} Say how you'll know it's done — for example, “a 30-foot buffer, ¼ acre
          to plant in total.”
        </p>
        <RichTextEditor
          id="action-description"
          ariaLabelledBy="action-description-label"
          ariaDescribedBy="action-description-hint"
          size="short"
          initialContent={initial.description}
          onChange={(description) => setDraft((d) => ({ ...d, description }))}
        />
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="action-steps-label">
        <h2 id="action-steps-label" className={fieldLabel}>
          Steps
        </h2>
        <ListEditor<ActionStep>
          items={draft.steps}
          onChange={(steps) => set("steps", steps)}
          itemLabel="Step"
          addLabel="Add a step"
          emptyText="No steps yet — break the work into the things you'll do, in order."
          numbered
          newItem={(id) => ({ id, text: "", done: false })}
          lead={(step, update) => (
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              aria-label={`Step done: ${step.text || "new step"}`}
              checked={step.done}
              onChange={(event) => update({ done: event.target.checked })}
            />
          )}
        />
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="grid gap-1">
          <legend className={`${fieldLabel} mb-1`}>Start date</legend>
          <PlanDateInput
            id="action-start"
            value={draft.startDate}
            onChange={(date) => set("startDate", date)}
            invalid={!!startError}
            describedBy={startError ? "action-start-error" : undefined}
          />
          {startError && (
            <p id="action-start-error" role="alert" className="text-sm text-destructive">
              {startError}
            </p>
          )}
          {remindCheckbox("start", "Remind me when it’s time to start", draft.startDate)}
        </fieldset>
        <fieldset className="grid gap-1">
          <legend className={`${fieldLabel} mb-1`}>Target end date</legend>
          <PlanDateInput
            id="action-target"
            value={draft.targetEndDate}
            onChange={(date) => set("targetEndDate", date)}
            invalid={!!endError}
            describedBy={endError ? "action-target-error" : undefined}
          />
          {endError && (
            <p id="action-target-error" role="alert" className="text-sm text-destructive">
              {endError}
            </p>
          )}
          {remindCheckbox("due", "Remind me when it’s due", draft.targetEndDate)}
        </fieldset>
      </div>

      <div className="grid gap-2">
        <label htmlFor="action-who" className={fieldLabel}>
          Who will do it
        </label>
        <WrappingInput id="action-who" value={draft.who} onChange={(event) => set("who", event.target.value)} />
        <ActionContacts contactIds={draft.contactIds} onChange={(contactIds) => set("contactIds", contactIds)} />
      </div>

      <section className="flex flex-col gap-2" aria-labelledby="action-resources-label">
        <h2 id="action-resources-label" className={fieldLabel}>
          Resources needed — funds, equipment or technical assistance
        </h2>
        <RichTextEditor
          id="action-resources"
          ariaLabelledBy="action-resources-label"
          size="short"
          initialContent={initial.resources}
          onChange={(resources) => setDraft((d) => ({ ...d, resources }))}
        />
        <div className="mt-2 grid max-w-48 gap-1">
          <label htmlFor="action-budget" className="text-sm text-foreground">
            Total budget ($)
          </label>
          <Input
            id="action-budget"
            type="number"
            min={0}
            step="any"
            value={budgetText}
            aria-invalid={!!budgetError}
            aria-describedby={budgetError ? "action-budget-error" : undefined}
            onChange={(event) => setBudgetText(event.target.value)}
          />
          {budgetError && (
            <p id="action-budget-error" role="alert" className="text-sm text-destructive">
              {budgetError}
            </p>
          )}
        </div>
      </section>

      <fieldset className="flex flex-col gap-2">
        <legend className={`${fieldLabel} mb-1`}>Goals it serves</legend>
        {goals.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No major goals yet —{" "}
            <Link to="/goals" className="text-foreground underline underline-offset-2">
              add them on Goals
            </Link>
            .
          </p>
        ) : (
          goals.map((goal) => (
            <label key={goal.id} className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={draft.goalIds.includes(goal.id)}
                onChange={(event) => toggle("goalIds", goal.id, event.target.checked)}
              />
              {goal.text}
            </label>
          ))
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className={`${fieldLabel} mb-1`}>Zones</legend>
        {zones.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No management zones yet —{" "}
            <Link to="/map" className="text-foreground underline underline-offset-2">
              add them on Map and zones
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {zones.map((zone) => (
              <label key={zone.id} className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={draft.zoneIds.includes(zone.id)}
                  onChange={(event) => toggle("zoneIds", zone.id, event.target.checked)}
                />
                {zone.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <ActionMonitoring
        adapter={adapter}
        actionId={initial.id}
        monitoring={draft.monitoring}
        onChange={(monitoring) => set("monitoring", monitoring)}
        zoneIds={draft.zoneIds}
        completedOn={draft.completion.endDate}
      />

      <SectionAttachments adapter={adapter} place={place.action(initial.id)} placeName="this action" />

      {draft.sources.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="action-sources-label">
          <h2 id="action-sources-label" className={fieldLabel}>
            Made from these follow-ups
          </h2>
          <ul className="flex flex-col">
            {draft.sources.map((source) => {
              const text = followUpText(source.assessment, source.followUpId);
              return (
                <li
                  key={`${source.assessment}:${source.followUpId}`}
                  className="flex items-center justify-between gap-3 py-1 text-sm"
                >
                  <span>
                    {text ?? <span className="text-muted-foreground">(no longer on its Summary)</span>}{" "}
                    <span className="text-muted-foreground">—</span>{" "}
                    <Link
                      to={`/assessments/${source.assessment}/summary`}
                      className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      {guideline(source.assessment).shortTitle}
                    </Link>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => set("sources", draft.sources.filter((s) => s !== source))}
                  >
                    Take out
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!isDirty || isSaving || invalid}>
            {isSaving ? "Saving action…" : "Save action"}
          </Button>
          <SaveStatus isDirty={isDirty} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save this action." />
        </div>
        {confirmingDelete ? (
          <div className="flex items-center gap-2 text-sm">
            <span>Delete this action? Its follow-ups go back to waiting.</span>
            <Button type="button" variant="destructive" size="sm" onClick={handleDelete}>
              Yes, delete it
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)}>
            Delete action
          </Button>
        )}
      </div>
    </form>
  );
}
