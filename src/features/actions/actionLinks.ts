import type { Action, ActionStatus } from "@/lib/schema/actions";
import type { Assessment, ListItem } from "@/lib/schema/assessment";
import { comparePlanDates } from "@/lib/schema/planDate";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { assessmentGoalKey, type Goal } from "@/lib/schema/goals";
import { guideline } from "@/lib/schema/guidelines";
import type { RowRef } from "@/features/assessments/derive";

/**
 * How goals and actions join the assessments (docs/goals.md): which
 * assessment goals are major goals, which follow-ups became actions, and
 * which are still waiting. Pure functions of the loaded plan, so the
 * Summary, the Goals and Priority actions pages and Overview agree.
 */

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  done: "Done",
  dropped: "Dropped",
};

/** The paper's numbers; past them, a gentle note — never a limit (docs/goals.md, Decision 3). */
export const SUGGESTED_GOALS = { min: 3, max: 5 };
export const SUGGESTED_PRIORITY_ACTIONS = { min: 1, max: 5 };

type Assessments = Record<GuidelineId, Assessment>;

/** The chosen guidelines that are in Groundwork, in the order chosen. */
function inGroundwork(chosen: GuidelineId[]): GuidelineId[] {
  return chosen.filter((id) => guideline(id).content);
}

/** The action made from this follow-up, if there is one. */
export function actionForFollowUp(actions: Action[], assessment: GuidelineId, followUpId: string): Action | undefined {
  return actions.find((action) => action.sources.some((s) => s.assessment === assessment && s.followUpId === followUpId));
}

/** The major goal added from this assessment goal, if there is one. */
export function goalForAssessmentGoal(goals: Goal[], assessment: GuidelineId, goalId: string): Goal | undefined {
  const key = assessmentGoalKey(assessment, goalId);
  return goals.find((goal) => goal.from.includes(key));
}

/** Every chosen assessment's goals, as suggestions for major goals — keyed by `assessmentGoalKey`. */
export function assessmentGoalSuggestions(chosen: GuidelineId[], assessments: Assessments): RowRef[] {
  return inGroundwork(chosen).flatMap((id) =>
    assessments[id].summary.goals.map((goal) => ({
      id: assessmentGoalKey(id, goal.id),
      label: goal.text,
      section: guideline(id).shortTitle,
    })),
  );
}

export interface FollowUpGroup {
  id: GuidelineId;
  title: string;
  followUps: ListItem[];
}

/** Each chosen assessment's follow-ups that no action was made from yet, by guideline. */
export function unpromotedFollowUps(chosen: GuidelineId[], assessments: Assessments, actions: Action[]): FollowUpGroup[] {
  return inGroundwork(chosen)
    .map((id) => ({
      id,
      title: guideline(id).shortTitle,
      followUps: assessments[id].summary.followUps.filter((item) => !actionForFollowUp(actions, id, item.id)),
    }))
    .filter((group) => group.followUps.length > 0);
}

/**
 * The numbered list: actions planned or in progress, in priority order — also
 * what Overview shows as still to do. Done ones are on the project record,
 * dropped ones listed apart (docs/goals.md, *One list of actions*).
 */
export function listedActions(actions: Action[]): Action[] {
  return actions.filter((action) => action.status === "planned" || action.status === "in-progress");
}

/** Actions set aside — listed under the numbers, so one can be picked up again. */
export function droppedActions(actions: Action[]): Action[] {
  return actions.filter((action) => action.status === "dropped");
}

/** The actions serving a goal, in the order the user keeps them — what the Goals page lists under it (docs/related-items.md). */
export function actionsForGoal(actions: Action[], goalId: string): Action[] {
  return actions.filter((action) => action.goalIds.includes(goalId));
}

/**
 * Makes an action from a follow-up, or adds the follow-up to an existing
 * action. Returns the new list: a new action goes at the end.
 */
export function promoteFollowUp(
  actions: Action[],
  source: { assessment: GuidelineId; followUpId: string },
  into: Action,
): Action[] {
  const now = new Date().toISOString();
  const withSource = { ...into, sources: [...into.sources, source], updatedAt: now };
  if (actions.some((action) => action.id === into.id)) {
    return actions.map((action) => (action.id === into.id ? withSource : action));
  }
  return [...actions, withSource];
}

/**
 * Moves an action one place up or down the numbered list, swapping it with
 * its neighbour there. Done and dropped actions, which the list doesn't show,
 * keep their places.
 */
export function moveAction(actions: Action[], id: string, by: -1 | 1): Action[] {
  const listed = listedActions(actions);
  const i = listed.findIndex((a) => a.id === id);
  const neighbour = listed[i + by];
  if (i < 0 || !neighbour) return actions;
  const from = actions.findIndex((a) => a.id === id);
  const to = actions.indexOf(neighbour);
  const next = [...actions];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

/**
 * The project record (template p. 13): every done action,
 * newest first by actual end date; those with no end date last, in plan
 * order (docs/goals.md, step 2).
 */
export function projectRecord(actions: Action[]): Action[] {
  const done = actions.filter((action) => action.status === "done");
  const dated = done.filter((action) => action.completion.endDate);
  const undated = done.filter((action) => !action.completion.endDate);
  return [...dated.sort((a, b) => comparePlanDates(b.completion.endDate!, a.completion.endDate!)), ...undated];
}
