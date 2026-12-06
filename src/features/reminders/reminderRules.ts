import { latestVisit } from "@/features/timeline/timelineRules";
import type { Action, ActionReminder, MonitoringVisit } from "@/lib/schema/actions";
import { place, type Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import { planDateSeason, seasonIndex, seasonOfMonth, type PlanDate, type SeasonRef } from "@/lib/schema/planDate";

/**
 * Reminders (docs/reminders.md): shown in the app when their season comes,
 * worked out from the plan each time and never scheduled. `now` is passed in,
 * as the timeline's rules do, so it can be tested.
 */

export type Reminder =
  | { kind: "action"; key: string; which: ActionReminder; action: Action; date: PlanDate }
  | { kind: "retake"; key: string; point: PhotoPoint }
  | { kind: "upkeep"; key: string; action: Action; visit: MonitoringVisit };

export function currentSeason(now: Date): SeasonRef {
  return seasonOfMonth(now.getFullYear(), now.getMonth() + 1);
}

/** The season a date's reminder comes in: its own season, or a bare year's first (its winter). */
function seasonOf(date: PlanDate): SeasonRef {
  return planDateSeason(date) ?? { year: date.year, season: "winter" };
}

const isSame = (a: SeasonRef, b: SeasonRef) => seasonIndex(a) === seasonIndex(b);

/** A repeating reminder is up in each chosen season, unless it's been marked done for this one. */
function repeatsNow(each: SeasonRef["season"][], done: SeasonRef | null, current: SeasonRef): boolean {
  return each.includes(current.season) && !(done && isSame(done, current));
}

function actionReminders(action: Action, current: SeasonRef): Reminder[] {
  if (action.status === "done" || action.status === "dropped") return [];
  const reminders: Reminder[] = [];
  const arrived = (date: PlanDate | null): date is PlanDate =>
    date !== null && seasonIndex(seasonOf(date)) <= seasonIndex(current);
  // A one-off reminder past its season stays up until it's dealt with.
  if (action.remind.includes("start") && action.status === "planned" && arrived(action.startDate)) {
    reminders.push({ kind: "action", key: `action:${action.id}:start`, which: "start", action, date: action.startDate });
  }
  if (action.remind.includes("due") && arrived(action.targetEndDate)) {
    reminders.push({ kind: "action", key: `action:${action.id}:due`, which: "due", action, date: action.targetEndDate });
  }
  return reminders;
}

/** A photo at the point dated in this season counts as the retake done. */
function retakenThisSeason(point: PhotoPoint, photos: Photo[], current: SeasonRef): boolean {
  return photos.some((photo) => {
    if (!photo.takenOn || !photo.places.includes(place.point(point.id))) return false;
    const season = planDateSeason(photo.takenOn);
    return season !== null && isSame(season, current);
  });
}

export function buildReminders({
  actions,
  photoPoints,
  photos,
  now,
}: {
  actions: Action[];
  photoPoints: PhotoPoint[];
  photos: Photo[];
  now: Date;
}): Reminder[] {
  const current = currentSeason(now);
  const forActions = actions.flatMap((action) => actionReminders(action, current));
  const retakes: Reminder[] = photoPoints
    .filter((point) => repeatsNow(point.retakeEach, point.reminderDone, current) && !retakenThisSeason(point, photos, current))
    .map((point) => ({ kind: "retake", key: `retake:${point.id}`, point }));
  // Upkeep comes from each action's latest visit only, as on the timeline.
  const upkeep: Reminder[] = actions
    .filter((action) => action.status !== "dropped")
    .flatMap((action) => {
      const visit = latestVisit(action.monitoring.log);
      return visit && visit.followUp.trim() && repeatsNow(visit.remindEach, visit.reminderDone, current)
        ? [{ kind: "upkeep" as const, key: `upkeep:${action.id}:${visit.id}`, action, visit }]
        : [];
    });
  return [...forActions, ...retakes, ...upkeep];
}

/**
 * *Done for this season* on an action's reminder: a one-off one is turned off;
 * an upkeep one is marked done for this season. Returns the actions to save.
 */
export function actionsWithReminderDone(actions: Action[], reminder: Reminder, now: Date): Action[] {
  if (reminder.kind === "retake") return actions;
  return actions.map((action) => {
    if (action.id !== reminder.action.id) return action;
    if (reminder.kind === "action") return { ...action, remind: action.remind.filter((which) => which !== reminder.which) };
    const log = action.monitoring.log.map((visit) =>
      visit.id === reminder.visit.id ? { ...visit, reminderDone: currentSeason(now) } : visit,
    );
    return { ...action, monitoring: { ...action.monitoring, log } };
  });
}

/** *Done for this season* on a retake reminder. Returns the photo points to save. */
export function pointsWithReminderDone(points: PhotoPoint[], reminder: Reminder, now: Date): PhotoPoint[] {
  if (reminder.kind !== "retake") return points;
  return points.map((point) => (point.id === reminder.point.id ? { ...point, reminderDone: currentSeason(now) } : point));
}

/** Whether a reminder is set on an action, for the timeline's bell. */
export function hasReminder(action: Action): boolean {
  if (action.status === "done" || action.status === "dropped") return false;
  return action.remind.includes("due") || (action.remind.includes("start") && action.status === "planned");
}
