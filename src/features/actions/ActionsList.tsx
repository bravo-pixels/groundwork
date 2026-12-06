import { Link, useNavigate } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { newAction, type Action } from "@/lib/schema/actions";
import type { Assessment, ListItem } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { Goal } from "@/lib/schema/goals";
import { PLAN_GOALS } from "@/lib/schema/planGoalsCanon";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import {
  droppedActions,
  listedActions,
  moveAction,
  promoteFollowUp,
  SUGGESTED_PRIORITY_ACTIONS,
  unpromotedFollowUps,
} from "./actionLinks";
import { focusFor } from "@/features/reviews/reviewRules";
import { ActionCard } from "./ActionCard";
import { SELECT_CLASS } from "./actionText";
import { NewActionForm } from "./NewActionForm";
import { LearnMore } from "@/features/help/LearnMore";

interface ActionsListProps {
  adapter: StorageAdapter;
  actions: Action[];
  goals: Goal[];
  chosen: GuidelineId[];
  assessments: Record<GuidelineId, Assessment>;
}

/**
 * Template pp. 11–12: the priority actions planned or in progress, in
 * priority order; those dropped; and the assessments' follow-ups still
 * waiting to become actions (docs/goals.md, *One list of actions*). Done
 * ones are on the Project record page. Each change here saves at once; an
 * action's details are on its own page.
 */
export function ActionsList({ adapter, actions, goals, chosen, assessments }: ActionsListProps) {
  const navigate = useNavigate();
  const saveActions = usePlanStore((state) => state.saveActions);
  const saveStatus = usePlanStore((state) => state.saves.actions.status);
  const saveError = usePlanStore((state) => state.saves.actions.error);
  const reviews = usePlanStore((state) => state.reviews?.reviews);
  const focus = reviews ? focusFor(new Date(), reviews) : null;

  const listed = listedActions(actions);
  const dropped = droppedActions(actions);
  const waiting = unpromotedFollowUps(chosen, assessments, actions);

  async function add(title: string, source?: { assessment: GuidelineId; followUpId: string }) {
    const action = newAction(title);
    // A new action goes at the end of the list.
    const next = source ? promoteFollowUp(actions, source, action) : [...actions, action];
    if (await saveActions(adapter, next)) {
      void navigate(`/actions/${action.id}`);
      // The new page starts at its top, not wherever this list was scrolled to.
      window.scrollTo(0, 0);
    }
  }

  async function addToExisting(actionId: string, source: { assessment: GuidelineId; followUpId: string }) {
    const into = actions.find((action) => action.id === actionId);
    if (into) await saveActions(adapter, promoteFollowUp(actions, source, into));
  }

  const list = (
    <ol className="flex flex-col gap-2">
      {listed.map((action, i) => (
        <ActionCard
          key={action.id}
          action={action}
          number={i + 1}
          focusYear={focus?.actionIds.has(action.id) ? focus.year : undefined}
          goals={goals}
          isFirst={i === 0}
          isLast={i === listed.length - 1}
          onMove={(by) => void saveActions(adapter, moveAction(actions, action.id, by))}
        />
      ))}
    </ol>
  );

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="heading-1">Priority actions</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">{PLAN_GOALS.priorityActions.prompt}</p>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          {PLAN_GOALS.priorityActions.goalsVersusActions}
          <LearnMore topic="assessments" />
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your actions." />
        </div>
      </div>

      <section aria-labelledby="priority-actions-heading" className="flex flex-col gap-3">
        <h2 id="priority-actions-heading" className="heading-2">
          Your priority actions
        </h2>
        {listed.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {actions.length === 0
              ? "No priority actions yet — add one, or make one from your assessments' follow-ups below."
              : "None planned or in progress — add one, or make one from your assessments' follow-ups below."}
          </p>
        ) : (
          list
        )}
        {listed.length > SUGGESTED_PRIORITY_ACTIONS.max && (
          <p className="max-w-prose text-sm text-muted-foreground">
            The plan suggests one to five priority actions — the ones that matter most this year. More is fine if you
            need them.
          </p>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">
          Done actions move to your <Link to="/project-record" className="underline underline-offset-2">project record</Link>.
        </p>
        <NewActionForm id="new-priority-action" label="New priority action" addLabel="Add a priority action" onAdd={(title) => void add(title)} />
        {dropped.length > 0 && (
          <div className="mt-2 flex flex-col gap-2">
            <h3 className="heading-3">Dropped</h3>
            <p className="max-w-prose text-sm text-muted-foreground">
              Set aside for now. Change one's status on its page to pick it up again.
            </p>
            <ul className="flex flex-col gap-2">
              {dropped.map((action) => (
                <ActionCard key={action.id} action={action} goals={goals} />
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="follow-ups-heading" className="flex flex-col gap-3">
        <h2 id="follow-ups-heading" className="heading-2">
          Follow-ups from your assessments
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Potential follow-up actions you listed on each assessment's Summary that aren't actions yet. Make one an
          action, or add it to an action that already covers it.
        </p>
        {waiting.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {chosen.length === 0
              ? "None yet — choose and do your resource assessments first."
              : "None waiting — every follow-up is an action, or none are listed yet."}
          </p>
        ) : (
          waiting.map((group) => (
            <div key={group.id}>
              <h3 className="heading-3">
                <Link to={`/assessments/${group.id}/summary`} className="underline-offset-2 hover:underline">
                  {group.title}
                </Link>
              </h3>
              <ul className="mt-1 flex flex-col">
                {group.followUps.map((item) => (
                  <FollowUpRow
                    key={item.id}
                    item={item}
                    actions={actions}
                    onMake={() => void add(item.text, { assessment: group.id, followUpId: item.id })}
                    onAddTo={(actionId) => void addToExisting(actionId, { assessment: group.id, followUpId: item.id })}
                  />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

    </div>
  );
}

/** One follow-up waiting to become an action. */
function FollowUpRow({
  item,
  actions,
  onMake,
  onAddTo,
}: {
  item: ListItem;
  actions: Action[];
  onMake: () => void;
  onAddTo: (actionId: string) => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1 text-sm">
      <span className="flex-1">{item.text}</span>
      <span className="flex shrink-0 items-center gap-2">
        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" aria-label={`Make it an action: ${item.text}`} onClick={onMake}>
          Make it an action
        </Button>
        {actions.length > 0 && (
          <select
            aria-label={`Add to an existing action: ${item.text}`}
            className={`${SELECT_CLASS} h-7 max-w-48 text-xs`}
            value=""
            onChange={(event) => event.target.value && onAddTo(event.target.value)}
          >
            <option value="">Add to an action…</option>
            {actions.map((action) => (
              <option key={action.id} value={action.id}>
                {action.title}
              </option>
            ))}
          </select>
        )}
      </span>
    </li>
  );
}
