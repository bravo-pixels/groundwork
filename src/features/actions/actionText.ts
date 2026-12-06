import type { Action } from "@/lib/schema/actions";
import { formatPlanDate } from "@/lib/schema/planDate";

/** The native select's look, matching the date picker's. */
export const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30";

/** "Fall 2026 – Spring 2027", "starts Fall 2026", "by Spring 2027", or "" with no dates. */
export function actionDates(action: Pick<Action, "startDate" | "targetEndDate">): string {
  const start = action.startDate ? formatPlanDate(action.startDate) : "";
  const end = action.targetEndDate ? formatPlanDate(action.targetEndDate) : "";
  if (start && end) return `${start} – ${end}`;
  if (start) return `starts ${start}`;
  if (end) return `by ${end}`;
  return "";
}

/** "$750", or "" if no budget is entered. */
export function dollars(amount: number | null): string {
  return amount === null ? "" : "$" + amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** The project record's dates, start date to finished: "Summer 2026 – September 2026", one alone ("May 2026" when both are the same), or "". */
export function recordDates(action: Pick<Action, "startDate" | "completion">): string {
  const { startDate } = action;
  const { endDate } = action.completion;
  const dates = [startDate, endDate].filter((date) => date !== null).map((date) => formatPlanDate(date));
  return [...new Set(dates)].join(" – ");
}
