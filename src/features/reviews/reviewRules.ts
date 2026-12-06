import type { Action, MonitoringVisit } from "@/lib/schema/actions";
import { newestNotesFirst, type FieldNote } from "@/lib/schema/notes";
import type { Photo } from "@/lib/schema/photo";
import type { PlanDate } from "@/lib/schema/planDate";
import type { AnnualReview } from "@/lib/schema/reviews";

/**
 * The rules behind annual reviews (docs/annual-review.md): which year is due,
 * the five-year update, and the year at a glance — worked out from the plan
 * each time, never stored (Decision 3).
 */

/** When the plan began: the cover page's plan date, or failing that the first review's year. */
export function planStartYear(planDate: PlanDate | null, reviews: AnnualReview[]): number | null {
  if (planDate) return planDate.year;
  const years = reviews.map((review) => review.year);
  return years.length ? Math.min(...years) : null;
}

/**
 * The year a new review should look back on: the year just past if the plan
 * covered it and it isn't reviewed yet (Decision 1), else this year — a
 * review can be done any time — or `null` if both are reviewed.
 */
export function yearToReview(now: Date, startYear: number | null, reviews: AnnualReview[]): number | null {
  const reviewed = new Set(reviews.map((review) => review.year));
  const lastYear = now.getFullYear() - 1;
  if (startYear !== null && startYear <= lastYear && !reviewed.has(lastYear)) return lastYear;
  if (!reviewed.has(now.getFullYear())) return now.getFullYear();
  return null;
}

/**
 * The year just past, when it's due a review and hasn't had one — for the
 * quiet reminder on Overview (Decision 8). `null` before the plan has been
 * through a whole calendar year.
 */
export function reviewDue(now: Date, startYear: number | null, reviews: AnnualReview[]): number | null {
  const lastYear = now.getFullYear() - 1;
  if (startYear === null || startYear > lastYear) return null;
  return reviews.some((review) => review.year === lastYear) ? null : lastYear;
}

/**
 * Whether a review of `year` is due the five-year update (Decision 7): five
 * years or more since the plan began, or since the last earlier review that
 * was a full update.
 */
export function fiveYearUpdateDue(year: number, startYear: number | null, reviews: AnnualReview[]): boolean {
  const fullUpdates = reviews.filter((review) => review.fullUpdate && review.year < year).map((review) => review.year);
  const from = Math.max(startYear ?? year, ...fullUpdates);
  return year - from >= 5;
}

interface VisitInYear {
  action: Action;
  visit: MonitoringVisit;
}

export interface YearAtAGlance {
  finished: Action[];
  /** Cost of the projects finished, and their budgets — `null` unless every one had a budget, so the two compare. */
  spent: number;
  budgeted: number | null;
  started: Action[];
  inProgress: Action[];
  visits: VisitInYear[];
  /** Visits whose "maintenance needed" was filled in. */
  maintenance: VisitInYear[];
  photosTaken: number;
  /** Photo points with a photo taken in the year. */
  pointsVisited: number;
  /** Field notes dated in the year, newest first. */
  notes: FieldNote[];
}

const inYear = (date: PlanDate | null, year: number) => date?.year === year;

/** What happened in `year`, from the plan as it is now. In plan order. */
export function yearAtAGlance(year: number, actions: Action[], photos: Photo[], notes: FieldNote[] = []): YearAtAGlance {
  const finished = actions.filter((action) => action.status === "done" && inYear(action.completion.endDate, year));
  const visits = actions.flatMap((action) =>
    action.monitoring.log.filter((visit) => inYear(visit.date, year)).map((visit) => ({ action, visit })),
  );
  const taken = photos.filter((photo) => inYear(photo.takenOn, year));
  const points = new Set(taken.flatMap((photo) => photo.places.filter((place) => place.startsWith("point:"))));
  return {
    finished,
    spent: finished.reduce((sum, action) => sum + (action.completion.cost ?? 0), 0),
    budgeted:
      finished.length && finished.every((action) => action.budget !== null)
        ? finished.reduce((sum, action) => sum + (action.budget ?? 0), 0)
        : null,
    started: actions.filter(
      (action) => (action.status === "in-progress" || action.status === "done") && inYear(action.startDate, year),
    ),
    inProgress: actions.filter((action) => action.status === "in-progress"),
    visits,
    maintenance: visits.filter(({ visit }) => visit.followUp.trim() !== ""),
    photosTaken: taken.length,
    pointsVisited: points.size,
    notes: newestNotesFirst(notes.filter((note) => inYear(note.date, year))),
  };
}

/** Actions still to do — planned or in progress — the ones a review can choose to focus on. */
export function openActions(actions: Action[]): Action[] {
  return actions.filter((action) => action.status === "planned" || action.status === "in-progress");
}

/** "3 projects finished · 5 visits · vision looked over" — one line for the review list. */
export function reviewSummary(review: AnnualReview, glance: YearAtAGlance): string {
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const parts = [
    glance.finished.length ? plural(glance.finished.length, "project finished", "projects finished") : "",
    glance.visits.length ? plural(glance.visits.length, "visit", "visits") : "",
    glance.notes.length ? plural(glance.notes.length, "field note", "field notes") : "",
    review.focusActionIds.length ? `${review.focusActionIds.length} in focus` : "",
    review.fullUpdate ? "five-year update" : "",
  ].filter(Boolean);
  return parts.join(" · ") || "Nothing recorded for the year";
}

/**
 * The actions in focus for the year ahead, from the latest review that looks
 * ahead to this year or later — for the "Focus for 2027" mark on action cards.
 */
export function focusFor(now: Date, reviews: AnnualReview[]): { year: number; actionIds: Set<string> } | null {
  const latest = [...reviews].sort((a, b) => b.year - a.year)[0];
  if (!latest || latest.year + 1 < now.getFullYear()) return null;
  return { year: latest.year + 1, actionIds: new Set(latest.focusActionIds) };
}
