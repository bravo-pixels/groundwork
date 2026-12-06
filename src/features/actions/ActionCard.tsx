import { ArrowDown, ArrowUp } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type { Action } from "@/lib/schema/actions";
import type { Goal } from "@/lib/schema/goals";
import { formatPlanDate } from "@/lib/schema/planDate";
import { ACTION_STATUS_LABELS } from "./actionLinks";
import { actionDates } from "./actionText";
import { lastMonitored } from "./monitoring";

interface ActionCardProps {
  action: Action;
  /** Its place in the list — numbered for priority actions. */
  number?: number;
  /** The year ahead it's a focus for, from the latest annual review. */
  focusYear?: number;
  goals: Goal[];
  /** Up and down arrows, for the numbered list; none without it. */
  onMove?: (by: -1 | 1) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

/** One action in a list: its title (a link to its page), status, dates and the goals it serves. */
export function ActionCard({ action, number, focusYear, goals, onMove, isFirst, isLast }: ActionCardProps) {
  const served = goals.filter((goal) => action.goalIds.includes(goal.id));
  const stepsDone = action.steps.filter((step) => step.done).length;
  const monitored = lastMonitored(action);
  const details = [
    ACTION_STATUS_LABELS[action.status],
    actionDates(action),
    action.steps.length ? `${stepsDone} of ${action.steps.length} steps done` : "",
    monitored ? `last monitored ${formatPlanDate(monitored)}` : "",
    focusYear ? `focus for ${focusYear}` : "",
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 rounded-lg border border-border bg-card px-3 py-2 text-card-foreground">
      {number !== undefined && (
        <span className="w-5 shrink-0 pt-0.5 text-right text-sm text-muted-foreground">{number}.</span>
      )}
      <div className="flex-1">
        <Link to={`/actions/${action.id}`} className="font-medium underline-offset-2 hover:underline">
          {action.title}
        </Link>
        <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        {served.length > 0 && (
          <p className="text-sm text-muted-foreground">Serves: {served.map((goal) => goal.text).join("; ")}</p>
        )}
      </div>
      {onMove && (
      <div className="flex shrink-0 gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Move “${action.title}” up`}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          <ArrowUp aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Move “${action.title}” down`}
          disabled={isLast}
          onClick={() => onMove(1)}
        >
          <ArrowDown aria-hidden="true" />
        </Button>
      </div>
      )}
    </li>
  );
}
