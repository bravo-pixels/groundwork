import type { Action } from "@/lib/schema/actions";
import type { FieldNote } from "@/lib/schema/notes";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { guideline, isGuidelineId } from "@/lib/schema/guidelines";
import type { Photo, Place } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import { formatPlanDate, planDateSortKey, type PlanDate } from "@/lib/schema/planDate";
import type { Zone } from "@/lib/schema/zones";
import { zonePath } from "@/features/map/zoneLinks";

/** Newest first; photos with no date at all go last, most recently added first. */
export function newestFirst(photos: Photo[]): Photo[] {
  return [...photos].sort((a, b) => {
    const keyA = a.takenOn ? planDateSortKey(a.takenOn) : "";
    const keyB = b.takenOn ? planDateSortKey(b.takenOn) : "";
    if (keyA !== keyB) return keyA < keyB ? 1 : -1;
    return a.addedAt < b.addedAt ? 1 : a.addedAt > b.addedAt ? -1 : 0;
  });
}

/** Oldest first, for a section's photos; undated photos go first, since they're usually old prints. */
export function oldestFirst(photos: Photo[]): Photo[] {
  return newestFirst(photos).reverse();
}

export interface YearGroup {
  /** "2026", or "Date not known". */
  heading: string;
  photos: Photo[];
}

/** Photos newest first, grouped under their year. */
export function byYear(photos: Photo[]): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const photo of newestFirst(photos)) {
    const heading = photo.takenOn ? String(photo.takenOn.year) : "Date not known";
    const last = groups[groups.length - 1];
    if (last?.heading === heading) last.photos.push(photo);
    else groups.push({ heading, photos: [photo] });
  }
  return groups;
}

export function photoDateLabel(photo: Photo): string {
  return photo.takenOn ? formatPlanDate(photo.takenOn) : "Date not known";
}

/** The caption, or failing that the date: "Photo from 1952". */
export function photoAlt(photo: Photo): string {
  if (photo.caption.trim()) return photo.caption.trim();
  return photo.takenOn ? `Photo from ${formatPlanDate(photo.takenOn)}` : "Photo, date not known";
}

/** What a photo's places can name — whatever the plan has now. */
export interface PlaceContext {
  points: PhotoPoint[];
  zones: Zone[];
  /** The guidelines chosen for this property. */
  assessments: GuidelineId[];
  actions: Action[];
  notes: FieldNote[];
}

export interface PlaceInfo {
  place: Place;
  label: string;
  /** Where in the app the place is. */
  to: string;
}

/**
 * A place's name and link, or `null` for one that no longer exists (a
 * removed zone whose photo couldn't be rewritten) or that this version of
 * the app doesn't know — such places are left alone, never shown.
 */
export function placeInfo(place: Place, context: PlaceContext): PlaceInfo | null {
  if (place === "description") return { place, label: "Property description", to: "/description" };
  const [kind, id] = place.split(":") as [string, string | undefined];
  if (kind === "point") {
    const point = context.points.find((candidate) => candidate.id === id);
    return point ? { place, label: `${point.name} (photo point)`, to: `/photos/${point.id}` } : null;
  }
  if (kind === "zone") {
    const zone = context.zones.find((candidate) => candidate.id === id);
    return zone ? { place, label: `${zone.name} (zone)`, to: zonePath(zone.id) } : null;
  }
  if (kind === "assessment" && isGuidelineId(id) && context.assessments.includes(id)) {
    return { place, label: guideline(id).shortTitle, to: `/assessments/${id}/summary` };
  }
  if (kind === "note") {
    const note = context.notes.find((candidate) => candidate.id === id);
    return note ? { place, label: `Field note${note.date ? `, ${formatPlanDate(note.date)}` : ""}`, to: "/notes" } : null;
  }
  if (kind === "action") {
    const action = context.actions.find((candidate) => candidate.id === id);
    return action ? { place, label: `${action.title} (action)`, to: `/actions/${action.id}` } : null;
  }
  return null;
}

/** The places a photo can be put, in the order the plan reads. */
export function placeChoices(context: PlaceContext): PlaceInfo[] {
  const places: Place[] = [
    ...context.points.map((point) => `point:${point.id}`),
    "description",
    ...context.zones.map((zone) => `zone:${zone.id}`),
    ...context.assessments.map((id) => `assessment:${id}`),
    ...context.actions.map((action) => `action:${action.id}`),
  ];
  return places.map((place) => placeInfo(place, context)).filter((info): info is PlaceInfo => info !== null);
}

/** A photo point's photos as its timeline reads: oldest first, then the undated ones; ties in the order added. */
export function photosAtPoint(photos: Photo[], pointId: string): Photo[] {
  const key = (photo: Photo) => (photo.takenOn ? planDateSortKey(photo.takenOn) : "9999");
  return photos
    .filter((photo) => photo.places.includes(`point:${pointId}`))
    .sort((a, b) => key(a).localeCompare(key(b)) || a.addedAt.localeCompare(b.addedAt));
}

export interface ComparedPair {
  from: Photo | null;
  to: Photo | null;
}

/**
 * The two photos a point shows side by side. A side the user chose stays
 * while its photo is at the point; the app fills the other with the first or
 * latest dated photo (or an undated one, with fewer than two dated). With one
 * photo, it's the before. `photos` are the point's, in timeline order.
 */
export function comparePair(point: PhotoPoint, photos: Photo[]): ComparedPair {
  if (photos.length < 2) return { from: photos[0] ?? null, to: null };
  const find = (id: string | undefined) => photos.find((photo) => photo.id === id) ?? null;
  const chosenFrom = find(point.compare?.from);
  const chosenTo = point.compare?.to === point.compare?.from ? null : find(point.compare?.to);
  const dated = photos.filter((photo) => photo.takenOn);
  const pickable = dated.length >= 2 ? dated : photos;
  const from = chosenFrom ?? pickable.find((photo) => photo.id !== chosenTo?.id) ?? null;
  const to = chosenTo ?? [...pickable].reverse().find((photo) => photo.id !== from?.id) ?? null;
  return { from, to };
}

/** The pair after a Before or After button is clicked; picking the other side's photo swaps the two. */
export function choosePair(pair: ComparedPair, side: "from" | "to", id: string): PhotoPoint["compare"] {
  if (!pair.from || !pair.to) return null;
  const ids = { from: pair.from.id, to: pair.to.id };
  const other = side === "from" ? "to" : "from";
  if (ids[other] === id) return { from: ids.to, to: ids.from };
  return { ...ids, [side]: id };
}

/** The photo every time label counts from: the earliest dated one. */
export function timelineStart(photos: Photo[]): Photo | null {
  return photos.find((photo) => photo.takenOn) ?? null;
}

/** "Start", "2 years later", "About 5 years later" — `null` for a photo with no date. */
export function timeLabel(photo: Photo, start: Photo | null): string | null {
  if (!photo.takenOn || !start?.takenOn) return null;
  if (photo.id === start.id) return "Start";
  const from = start.takenOn;
  const to = photo.takenOn;
  const exact = from.day !== undefined && to.day !== undefined;
  const isYearOnly = (date: PlanDate) => date.season === undefined && date.month === undefined;
  if (isYearOnly(from) || isYearOnly(to)) {
    return to.year === from.year ? "About the same time" : `About ${later(to.year - from.year, "year")}`;
  }
  const days = Math.round((Date.parse(planDateSortKey(to)) - Date.parse(planDateSortKey(from))) / 86_400_000);
  if (exact && days === 0) return "Same day";
  if (!exact && days < 45) return "About the same time";
  const text =
    days < 45
      ? later(days, "day")
      : days < 334
        ? later(Math.round(days / 30.44), "month")
        : later(Math.round(days / 365.25), "year");
  return exact ? text : `About ${text}`;
}

function later(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"} later`;
}

/** "6 photos, 1952–2026", "1 photo, 2026", "No photos yet". */
export function pointSummary(photos: Photo[]): string {
  if (photos.length === 0) return "No photos yet";
  const count = photos.length === 1 ? "1 photo" : `${photos.length} photos`;
  const years = photos.flatMap((photo) => (photo.takenOn ? [photo.takenOn.year] : []));
  if (years.length === 0) return count;
  const first = Math.min(...years);
  const last = Math.max(...years);
  return `${count}, ${first === last ? first : `${first}–${last}`}`;
}

/** "4 photo points · 31 photos · latest October 2026" — `null` with no photos and no points. */
export function photosAtAGlance(pointCount: number, photos: Photo[]): string | null {
  if (pointCount === 0 && photos.length === 0) return null;
  const parts: string[] = [];
  if (pointCount > 0) parts.push(pointCount === 1 ? "1 photo point" : `${pointCount} photo points`);
  parts.push(photos.length === 1 ? "1 photo" : `${photos.length} photos`);
  const latest = newestFirst(photos).find((photo) => photo.takenOn);
  if (latest?.takenOn) parts.push(`latest ${formatPlanDate(latest.takenOn)}`);
  return parts.join(" · ");
}

/** What the Photos page's *Add photo point* starts with when it's opened from a zone or an action. */
export interface NewPointRequest {
  zoneIds: string[];
  /** The action the new point gives a before and after to; it's watched from the point once made. */
  actionId: string | null;
}

/**
 * The Photos page with *Add photo point* ready: `/photos?new-point&zones=a,b&action=x`
 * (docs/photos.md, *Simpler photos*). Photo points are made only there.
 */
export function newPointPath({ zoneIds, actionId }: NewPointRequest): string {
  const params = new URLSearchParams();
  params.set("new-point", "");
  if (zoneIds.length > 0) params.set("zones", zoneIds.join(","));
  if (actionId) params.set("action", actionId);
  return `/photos?${params.toString().replace("new-point=", "new-point")}`;
}

/** The request in the Photos page's address, keeping only zones and an action that exist; `null` without one. */
export function readNewPointRequest(params: URLSearchParams, zoneIds: string[], actionIds: string[]): NewPointRequest | null {
  if (!params.has("new-point")) return null;
  const zones = (params.get("zones") ?? "").split(",").filter((id) => zoneIds.includes(id));
  const action = params.get("action");
  return { zoneIds: zones, actionId: action && actionIds.includes(action) ? action : null };
}

/** The *Where* menu's choice for photos that belong nowhere yet. */
export const NOT_PLACED = "not-placed";

/** Whether a photo shows nowhere in the plan: no places, or only ones that are gone. */
export function isNotPlaced(photo: Photo, context: PlaceContext): boolean {
  return photo.places.every((place) => placeInfo(place, context) === null);
}

export interface PlaceWithPhotos extends PlaceInfo {
  count: number;
}

/** The places that have photos, in the order the plan reads, each with how many — the Photos page's *Where* menu. */
export function placesWithPhotos(photos: Photo[], context: PlaceContext): PlaceWithPhotos[] {
  return placeChoices(context)
    .map((info) => ({ ...info, count: photos.filter((photo) => photo.places.includes(info.place)).length }))
    .filter((info) => info.count > 0);
}

/**
 * The photos *All photos* shows: those placed at `at`, the ones not placed
 * yet for `NOT_PLACED`, or every one for `""`.
 */
export function photosWhere(photos: Photo[], at: string, context: PlaceContext): Photo[] {
  if (at === "") return photos;
  if (at === NOT_PLACED) return photos.filter((photo) => isNotPlaced(photo, context));
  return photos.filter((photo) => photo.places.includes(at));
}
