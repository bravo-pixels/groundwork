import { Link } from "react-router";
import { ACTION_STATUS_LABELS, listedActions, unpromotedFollowUps } from "@/features/actions/actionLinks";
import { actionDates } from "@/features/actions/actionText";
import type { Action } from "@/lib/schema/actions";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { Goal } from "@/lib/schema/goals";

interface PlanRoundupProps {
  goals: Goal[];
  actions: Action[];
  /** The property's chosen guidelines, in sidebar order. */
  chosen: GuidelineId[];
  assessments: Record<GuidelineId, Assessment>;
}

/**
 * Where the plan is headed (docs/overview.md): the major goals, the priority
 * actions still to do with their status, and how many assessment follow-ups
 * are waiting to become actions.
 */
export function PlanRoundup({ goals, actions, chosen, assessments }: PlanRoundupProps) {
  const open = listedActions(actions);
  const waiting = unpromotedFollowUps(chosen, assessments, actions).reduce((sum, group) => sum + group.followUps.length, 0);

  return (
    <>
      <section aria-labelledby="overview-goals" className="flex flex-col gap-2">
        <h2 id="overview-goals" className="heading-2">
          Major goals
        </h2>
        {goals.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No major goals yet —{" "}
            <Link to="/goals" className="text-foreground underline underline-offset-2">
              set them on Goals
            </Link>{" "}
            once your assessments are done.
          </p>
        ) : (
          <ol className="list-decimal pl-6 text-sm text-foreground marker:text-muted-foreground">
            {goals.map((goal) => (
              <li key={goal.id} className="py-0.5">
                {goal.text}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="overview-actions" className="flex flex-col gap-2">
        <h2 id="overview-actions" className="heading-2">
          Priority actions to do
        </h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {actions.length > 0
              ? "Every priority action is done or dropped."
              : "No priority actions yet."}{" "}
            <Link to="/actions" className="text-foreground underline underline-offset-2">
              Plan your actions
            </Link>
            .
          </p>
        ) : (
          <ol className="list-decimal pl-6 text-sm text-foreground marker:text-muted-foreground">
            {open.map((action) => (
              <li key={action.id} className="py-0.5">
                <Link to={`/actions/${action.id}`} className="underline-offset-2 hover:underline">
                  {action.title}
                </Link>
                <span className="text-muted-foreground">
                  {" "}
                  — {[ACTION_STATUS_LABELS[action.status].toLowerCase(), actionDates(action)].filter(Boolean).join(", ")}
                </span>
              </li>
            ))}
          </ol>
        )}
        {waiting > 0 && (
          <p className="text-sm text-muted-foreground">
            {waiting === 1 ? "1 follow-up" : `${waiting} follow-ups`} from your assessments{" "}
            {waiting === 1 ? "isn't an action yet" : "aren't actions yet"} —{" "}
            <Link to="/actions" className="text-foreground underline underline-offset-2">
              see Priority actions
            </Link>
            .
          </p>
        )}
      </section>
    </>
  );
}
