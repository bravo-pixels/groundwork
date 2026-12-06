import { fiveYearUpdateDue, planStartYear, reviewDue } from "@/features/reviews/reviewRules";
import type { Action, MonitoringVisit } from "@/lib/schema/actions";
import {
  formatPlanDate,
  formatSeason,
  planDateEnd,
  planDateSeason,
  planDateSortKey,
  seasonFromIndex,
  seasonIndex,
  seasonOfMonth,
  type PlanDate,
} from "@/lib/schema/planDate";
import type { AnnualReview } from "@/lib/schema/reviews";

/**
 * The timeline (docs/timeline.md): what needs doing this season and what's
 * coming, worked out from the plan each time and never stored. `now` is
 * passed in, as the review rules do, so it can be tested.
 */

export interface ActionRow {
  kind: "action";
  action: Action;
  /** "In progress", "2 of 5 steps", "Was due Summer 2026", who's doing it. */
  details: string[];
}

interface ReviewRow {
  kind: "review";
  year: number;
  fullUpdate: boolean;
}

export type TimelineRow = ActionRow | ReviewRow;

interface TimelineGroup {
  id: string;
  title: string;
  rows: TimelineRow[];
}

interface UpkeepRow {
  action: Action;
  visit: MonitoringVisit;
}

export interface Timeline {
  late: ActionRow[];
  /** This season first, then later seasons and years, in order; empty ones left out. */
  groups: TimelineGroup[];
  noDates: Action[];
  upkeep: UpkeepRow[];
}

function todayKey(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const hasPassed = (date: PlanDate, today: string) => planDateEnd(date) < today;

/** Where a date sits among the groups: its season, or after the last season of a bare year. */
function groupKey(date: PlanDate): number {
  const season = planDateSeason(date);
  return season ? seasonIndex(season) : date.year * 4 + 3.5;
}

function groupTitle(key: number, current: number): string {
  if (key === current) return `This season: ${formatSeason(seasonFromIndex(current))}`;
  if (!Number.isInteger(key)) return `Sometime in ${Math.floor(key / 4)}`;
  return formatSeason(seasonFromIndex(key));
}

function details(action: Action, today: string, late: boolean): string[] {
  const parts: string[] = [];
  if (action.status === "in-progress") parts.push("In progress");
  if (action.steps.length > 0) {
    parts.push(`${action.steps.filter((step) => step.done).length} of ${action.steps.length} steps`);
  }
  // The season heading says when; these say what's slipped.
  if (late && action.targetEndDate) parts.push(`Was due ${formatPlanDate(action.targetEndDate)}`);
  else if (action.status === "planned" && action.startDate && hasPassed(action.startDate, today)) {
    parts.push(`Was to start ${formatPlanDate(action.startDate)}`);
  }
  if (action.who.trim()) parts.push(action.who.trim());
  return parts;
}

/** The newest visit, by its date; undated visits count as oldest. */
export function latestVisit(log: MonitoringVisit[]): MonitoringVisit | undefined {
  return [...log].sort((a, b) => {
    const keyA = a.date ? planDateSortKey(a.date) : "";
    const keyB = b.date ? planDateSortKey(b.date) : "";
    return keyA < keyB ? 1 : keyA > keyB ? -1 : 0;
  })[0];
}

export function buildTimeline({
  actions,
  reviews,
  planDate,
  now,
}: {
  actions: Action[];
  reviews: AnnualReview[];
  planDate: PlanDate | null;
  now: Date;
}): Timeline {
  const today = todayKey(now);
  const current = seasonIndex(seasonOfMonth(now.getFullYear(), now.getMonth() + 1));
  const late: ActionRow[] = [];
  const noDates: Action[] = [];
  const byKey = new Map<number, TimelineRow[]>();
  const put = (key: number, row: TimelineRow) => byKey.set(key, [...(byKey.get(key) ?? []), row]);

  for (const action of actions) {
    if (action.status === "done" || action.status === "dropped") continue;
    const { startDate, targetEndDate } = action;
    const isLate = targetEndDate !== null && hasPassed(targetEndDate, today);
    const row: ActionRow = { kind: "action", action, details: details(action, today, isLate) };

    if (isLate) late.push(row);
    else if (action.status === "in-progress") put(current, row);
    else if (startDate) put(Math.max(groupKey(startDate), current), row);
    else if (targetEndDate) put(Math.max(groupKey(targetEndDate), current), row);
    else noDates.push(action);
  }

  const startYear = planStartYear(planDate, reviews);
  const due = reviewDue(now, startYear, reviews);
  if (due !== null) put(current, { kind: "review", year: due, fullUpdate: fiveYearUpdateDue(due, startYear, reviews) });

  // A bare year that has already begun belongs to now, not after this year's seasons.
  const merged = new Map<number, TimelineRow[]>();
  for (const [key, rows] of byKey) {
    const at = !Number.isInteger(key) && Math.floor(key / 4) <= Math.floor(current / 4) ? current : key;
    merged.set(at, [...(merged.get(at) ?? []), ...rows]);
  }
  const groups = [...merged.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, rows]) => ({ id: Number.isInteger(key) ? `season-${key}` : `year-${Math.floor(key / 4)}`, title: groupTitle(key, current), rows }));

  const upkeep = actions
    .filter((action) => action.status !== "dropped")
    .flatMap((action) => {
      const visit = latestVisit(action.monitoring.log);
      return visit && visit.followUp.trim() ? [{ action, visit }] : [];
    });

  return { late, groups, noDates, upkeep };
}

/** What's on the timeline now: running late, plus this season's rows. For Overview's line. */
export function thisSeasonCount(timeline: Timeline): { now: number; late: number } {
  const current = timeline.groups[0]?.title.startsWith("This season") ? timeline.groups[0].rows.length : 0;
  return { now: current + timeline.late.length, late: timeline.late.length };
}

/** Whether there's anything on the timeline at all. */
export function isEmpty(timeline: Timeline): boolean {
  return !timeline.late.length && !timeline.groups.length && !timeline.noDates.length && !timeline.upkeep.length;
}
