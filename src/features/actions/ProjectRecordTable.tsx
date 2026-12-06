import { Link } from "react-router";
import type { Action } from "@/lib/schema/actions";
import { formatPlanDate } from "@/lib/schema/planDate";
import { recordDates, dollars } from "./actionText";
import { lastMonitored } from "./monitoring";

/** The template's p. 13 table on screen: project, start/end date, cost, notes — each project a link to its page. */
export function ProjectRecordTable({ actions }: { actions: Action[] }) {
  if (actions.length === 0) {
    return <p className="text-sm text-muted-foreground">No finished projects yet — mark an action Done when it is.</p>;
  }
  const cell = "border-b border-border px-2 py-2 align-top";
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="text-left text-xs text-muted-foreground">
          <th scope="col" className={`${cell} w-[30%] font-medium`}>
            Project
          </th>
          <th scope="col" className={`${cell} w-[22%] font-medium`}>
            Start/end date
          </th>
          <th scope="col" className={`${cell} w-[12%] font-medium`}>
            Cost
          </th>
          <th scope="col" className={`${cell} font-medium`}>
            Notes
          </th>
        </tr>
      </thead>
      <tbody>
        {actions.map((action) => {
          const monitored = lastMonitored(action);
          return (
          <tr key={action.id}>
            <th scope="row" className={`${cell} text-left font-normal`}>
              <Link to={`/actions/${action.id}`} className="underline-offset-2 hover:underline">
                {action.title}
              </Link>
              {monitored && (
                <span className="block text-xs text-muted-foreground">Last monitored {formatPlanDate(monitored)}</span>
              )}
            </th>
            <td className={cell}>{recordDates(action)}</td>
            <td className={cell}>{dollars(action.completion.cost)}</td>
            <td className={`${cell} whitespace-pre-line`}>{action.completion.notes}</td>
          </tr>
          );
        })}
      </tbody>
    </table>
  );
}
