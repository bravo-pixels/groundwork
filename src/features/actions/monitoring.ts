import type { Action, ActionMonitoring, MonitoringVisit } from "@/lib/schema/actions";
import { place, type Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import { comparePlanDates, PlanDateSchema, type PlanDate } from "@/lib/schema/planDate";
import { comparePair, oldestFirst, photosAtPoint } from "@/features/photos/photoList";

/** An action's photos (template p. 14), oldest first. */
export function actionPhotos(photos: Photo[], actionId: string): Photo[] {
  const at = place.action(actionId);
  return oldestFirst(photos.filter((photo) => photo.places.includes(at)));
}

export interface BeforeAfter {
  /** The photo point they come from; `null` when the action isn't watched from one. */
  point: PhotoPoint | null;
  before: Photo | null;
  after: Photo | null;
}

/**
 * The p. 14 pair: the Before and After at the first photo point the action
 * is watched from that still exists (docs/photos.md, *Simpler photos*), as
 * that point's page shows them. An id whose point was removed is skipped.
 */
export function beforeAndAfter(action: Pick<Action, "monitoring">, points: PhotoPoint[], photos: Photo[]): BeforeAfter {
  const point = action.monitoring.pointIds.map((id) => points.find((p) => p.id === id)).find((p) => p !== undefined) ?? null;
  if (!point) return { point: null, before: null, after: null };
  const pair = comparePair(point, photosAtPoint(photos, point.id));
  return { point, before: pair.from, after: pair.to };
}

/** Visits newest first (as the screen shows them); undated visits last, in the order entered. */
export function visitsNewestFirst(log: MonitoringVisit[]): MonitoringVisit[] {
  const dated = log.filter((visit) => visit.date !== null);
  const undated = log.filter((visit) => visit.date === null);
  return [...dated.sort((a, b) => comparePlanDates(b.date!, a.date!)), ...undated];
}

/** Visits oldest first (as the printed sheet fills downward); undated visits last. */
export function visitsOldestFirst(log: MonitoringVisit[]): MonitoringVisit[] {
  const dated = log.filter((visit) => visit.date !== null);
  const undated = log.filter((visit) => visit.date === null);
  return [...dated.sort((a, b) => comparePlanDates(a.date!, b.date!)), ...undated];
}

/** The latest dated visit's date, or `null`. */
export function lastMonitored(action: Pick<Action, "monitoring">): PlanDate | null {
  return visitsNewestFirst(action.monitoring.log)[0]?.date ?? null;
}

/** Monitored once it has a visit in its log. */
export function isMonitored(action: Pick<Action, "monitoring">): boolean {
  return action.monitoring.log.length > 0;
}

/** Whether the action has anything entered for monitoring, photos included. */
function hasMonitoring(action: Action, photos: Photo[]): boolean {
  const { photoNotes, notes, pointIds, log } = action.monitoring;
  return (
    photoNotes.trim() !== "" ||
    notes.trim() !== "" ||
    pointIds.length > 0 ||
    log.length > 0 ||
    photos.some((photo) => photo.places.includes(place.action(action.id)))
  );
}

/** The actions that print monitoring sheets: in progress, done, or with any monitoring. In plan order. */
export function actionsToMonitor(actions: Action[], photos: Photo[]): Action[] {
  return actions.filter(
    (action) => action.status === "in-progress" || action.status === "done" || hasMonitoring(action, photos),
  );
}

/** Today as a plan date, to the day. */
export function today(now = new Date()): PlanDate {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** A new, empty visit dated today. */
export function newVisit(now = new Date()): MonitoringVisit {
  return { id: crypto.randomUUID(), date: today(now), notes: "", followUp: "", remindEach: [], reminderDone: null };
}

/** What's wrong with a plan date as typed, or `undefined` if nothing (or if it's blank). */
export function planDateError(date: PlanDate | null): string | undefined {
  if (date === null) return undefined;
  const check = PlanDateSchema.safeParse(date);
  return check.success ? undefined : check.error.issues[0]?.message;
}

/**
 * Monitoring as it's saved: text trimmed, visits with no date and nothing
 * written dropped, and the log newest first.
 */
export function tidyMonitoring(monitoring: ActionMonitoring): ActionMonitoring {
  const log = monitoring.log
    .map((visit) => ({ ...visit, notes: visit.notes.trim(), followUp: visit.followUp.trim() }))
    .filter((visit) => visit.date !== null || visit.notes !== "" || visit.followUp !== "");
  return {
    ...monitoring,
    photoNotes: monitoring.photoNotes.trim(),
    notes: monitoring.notes.trim(),
    log: visitsNewestFirst(log),
  };
}
