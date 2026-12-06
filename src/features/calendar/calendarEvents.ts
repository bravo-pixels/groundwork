import { latestVisit } from "@/features/timeline/timelineRules";
import { planStartYear } from "@/features/reviews/reviewRules";
import type { Action } from "@/lib/schema/actions";
import { formatPlanDate, planDateEnd, type PlanDate, type Season } from "@/lib/schema/planDate";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import type { AnnualReview } from "@/lib/schema/reviews";

/**
 * Add to calendar (docs/calendar.md): the plan's upcoming dates as calendar
 * reminders, worked out from the plan each time and never stored. Each one
 * lands on a single day, as a 9 a.m. reminder (icsText.ts writes the time).
 * `now` is passed in, as the timeline's rules do, so it can be tested.
 */

/** A calendar day, `"2026-09-01"`. */
export type Day = string;

export interface CalendarEvent {
  /** The same for the same item every time the file is saved (Decision 4). */
  uid: string;
  kind: "start" | "due" | "retake" | "upkeep" | "review";
  day: Day;
  summary: string;
  description: string;
  /** Repeats every year on the same day. */
  yearly: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (year: number, month: number, day: number): Day => `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;

/** The first month of each season; winter starts the December before the year it's stored under. */
const FIRST_MONTH: Record<Season, number> = { winter: 12, spring: 3, summer: 6, fall: 9 };
const LAST_MONTH: Record<Season, number> = { winter: 2, spring: 5, summer: 8, fall: 11 };

/** A start lands on the first day of its span: Fall 2026 → September 1; Winter 2026–27 → December 1, 2026. */
export function startDay(date: PlanDate): Day {
  if (date.month !== undefined) return ymd(date.year, date.month, date.day ?? 1);
  if (date.season) return ymd(date.season === "winter" ? date.year - 1 : date.year, FIRST_MONTH[date.season], 1);
  return ymd(date.year, 1, 1);
}

/** A due date lands on the first day of its span's last month, so there's still a month to finish (Decision 2). */
export function dueDay(date: PlanDate): Day {
  if (date.month !== undefined) return ymd(date.year, date.month, date.day ?? 1);
  if (date.season) return ymd(date.year, LAST_MONTH[date.season], 1);
  return ymd(date.year, 12, 1);
}

function dayOf(date: Date): Day {
  return ymd(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function tomorrowOf(now: Date): Day {
  return dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

/**
 * The day a one-off reminder goes on, or `null` once its date is over. A day
 * already gone, in a span that isn't over, moves to tomorrow: an event in the
 * past reaches no one.
 */
function oneOffDay(day: Day, date: PlanDate, tomorrow: Day): Day | null {
  if (planDateEnd(date) < tomorrow) return null;
  return day < tomorrow ? tomorrow : day;
}

/** The next time `month`/`day` comes round, from tomorrow on. */
function nextYearly(month: number, day: number, tomorrow: Day, fromYear = 0): Day {
  const year = Math.max(Number(tomorrow.slice(0, 4)), fromYear);
  const thisYear = ymd(year, month, day);
  return thisYear >= tomorrow ? thisYear : ymd(year + 1, month, day);
}

/** Only letters, digits and dashes, so an id is safe in a `UID`. */
function uidPart(id: string): string {
  return id.replace(/[^A-Za-z0-9-]/g, "-");
}

function seasonWord(season: Season): string {
  return season[0]!.toUpperCase() + season.slice(1);
}

/** "Due by the end of Fall 2027" — or "Due October 15, 2026" for a day. */
function dueWords(date: PlanDate): string {
  return date.day !== undefined ? `Due ${formatPlanDate(date)}` : `Due by the end of ${formatPlanDate(date)}`;
}

function actionDetails(action: Action): string[] {
  const parts: string[] = [];
  if (action.steps.length > 0) {
    parts.push(`${action.steps.filter((step) => step.done).length} of ${action.steps.length} steps done.`);
  }
  if (action.who.trim()) parts.push(`Who: ${action.who.trim()}.`);
  return parts;
}

export function buildCalendarEvents({
  propertyId,
  propertyName,
  actions,
  photoPoints,
  reviews,
  planDate,
  now,
}: {
  propertyId: string;
  propertyName: string;
  actions: Action[];
  photoPoints: PhotoPoint[];
  reviews: AnnualReview[];
  planDate: PlanDate | null;
  now: Date;
}): CalendarEvent[] {
  const tomorrow = tomorrowOf(now);
  const from = `From your Groundwork plan, ${propertyName.trim() || "your property"}.`;
  const uid = (...parts: string[]) => `${parts.map(uidPart).join("-")}@${uidPart(propertyId)}.groundwork`;
  const events: CalendarEvent[] = [];

  for (const action of actions) {
    if (action.status === "done" || action.status === "dropped") continue;
    const { startDate, targetEndDate } = action;

    // Once it's in progress, it has started.
    if (startDate && action.status === "planned") {
      const day = oneOffDay(startDay(startDate), startDate, tomorrow);
      if (day) {
        const lines = [from, `Planned to start ${formatPlanDate(startDate)}.`];
        if (targetEndDate) lines.push(`${dueWords(targetEndDate)}.`);
        events.push({
          uid: uid("action", action.id, "start"),
          kind: "start",
          day,
          summary: `Start: ${action.title}`,
          description: [...lines, ...actionDetails(action)].join(" "),
          yearly: false,
        });
      }
    }

    if (targetEndDate) {
      const day = oneOffDay(dueDay(targetEndDate), targetEndDate, tomorrow);
      if (day) {
        events.push({
          uid: uid("action", action.id, "due"),
          kind: "due",
          day,
          summary: `Due: ${action.title}`,
          description: [from, `${dueWords(targetEndDate)}.`, ...actionDetails(action)].join(" "),
          yearly: false,
        });
      }
    }
  }

  for (const point of photoPoints) {
    for (const season of point.retakeEach) {
      const notes = [point.marker.trim() && `Marker: ${point.marker.trim()}`, point.facing.trim() && `Facing: ${point.facing.trim()}`]
        .filter(Boolean)
        .map((line) => (/[.!?]$/.test(line) ? line : `${line}.`));
      events.push({
        uid: uid("retake", point.id, season),
        kind: "retake",
        day: nextYearly(FIRST_MONTH[season], 1, tomorrow),
        summary: `Retake the photo at ${point.name.trim() || "your photo point"}`,
        description: [`Each ${season}. ${from}`, ...notes].join(" "),
        yearly: true,
      });
    }
  }

  // Upkeep comes from each action's latest visit only, as on the timeline.
  for (const action of actions) {
    if (action.status === "dropped") continue;
    const visit = latestVisit(action.monitoring.log);
    if (!visit || !visit.followUp.trim()) continue;
    for (const season of visit.remindEach) {
      events.push({
        uid: uid("upkeep", action.id, visit.id, season),
        kind: "upkeep",
        day: nextYearly(FIRST_MONTH[season], 1, tomorrow),
        summary: `Upkeep: ${action.title}`,
        description: `${seasonWord(season)} upkeep. ${from}\n${visit.followUp.trim()}`,
        yearly: true,
      });
    }
  }

  // The review looks back on the year just past, so it's due from the January after the plan's first year.
  const startYear = planStartYear(planDate, reviews);
  if (startYear !== null) {
    events.push({
      uid: uid("review"),
      kind: "review",
      day: nextYearly(1, 15, tomorrow, startYear + 1),
      summary: "Annual review of your plan",
      description: `${from} Look back on the year just past: what got done, what changed, and what to focus on next. In Groundwork, choose Annual review.`,
      yearly: true,
    });
  }

  return events.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/** "4 action dates · 2 repeating reminders · the annual review", for the dialog. */
export function calendarSummary(events: CalendarEvent[]): string[] {
  const actionDates = events.filter((event) => event.kind === "start" || event.kind === "due").length;
  const repeating = events.filter((event) => event.kind === "retake" || event.kind === "upkeep").length;
  const parts: string[] = [];
  if (actionDates) parts.push(`${actionDates} action ${actionDates === 1 ? "date" : "dates"}`);
  if (repeating) parts.push(`${repeating} repeating ${repeating === 1 ? "reminder" : "reminders"}`);
  if (events.some((event) => event.kind === "review")) parts.push("the annual review");
  return parts;
}
