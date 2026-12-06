import type { Action } from "@/lib/schema/actions";
import type { Goal } from "@/lib/schema/goals";
import type { PhotoPoint } from "@/lib/schema/photoPoints";

/**
 * What in the plan names a zone (docs/related-items.md). Pure functions of
 * the loaded plan: nothing about a zone's related items is stored on the
 * zone, so a zone page always agrees with the items that name it. Field
 * notes, photos and attachments join through their places (`notesAt`,
 * `attachmentsAt`, `SectionPhotos`).
 */

/** The actions planned in a zone, in the order the user keeps them. */
export function actionsInZone(actions: Action[], zoneId: string): Action[] {
  return actions.filter((action) => action.zoneIds.includes(zoneId));
}

/** The goals those actions serve, in the order of the Goals page, each once. */
export function goalsThroughActions(goals: Goal[], actions: Action[]): Goal[] {
  const served = new Set(actions.flatMap((action) => action.goalIds));
  return goals.filter((goal) => served.has(goal.id));
}

/** The photo points in a zone, in the order the user keeps them. */
export function pointsInZone(points: PhotoPoint[], zoneId: string): PhotoPoint[] {
  return points.filter((point) => point.zoneIds.includes(zoneId));
}

/** A zone's page. */
export function zonePath(zoneId: string): string {
  return `/map/zones/${zoneId}`;
}

export interface ZoneCounts {
  actions: number;
  points: number;
  photos: number;
  notes: number;
  attachments: number;
}

/** How many of each kind of item name a zone — what its table row and removal warning summarise. */
export function zoneCounts(
  zoneId: string,
  plan: {
    actions: Action[];
    points: PhotoPoint[];
    photos: { places: string[] }[];
    notes: { places: string[] }[];
    attachments: { places: string[] }[];
  },
): ZoneCounts {
  const here = `zone:${zoneId}`;
  return {
    actions: actionsInZone(plan.actions, zoneId).length,
    points: pointsInZone(plan.points, zoneId).length,
    photos: plan.photos.filter((photo) => photo.places.includes(here)).length,
    notes: plan.notes.filter((note) => note.places.includes(here)).length,
    attachments: plan.attachments.filter((attachment) => attachment.places.includes(here)).length,
  };
}

const COUNT_WORDS: [keyof ZoneCounts, string, string][] = [
  ["actions", "action", "actions"],
  ["points", "photo point", "photo points"],
  ["photos", "photo", "photos"],
  ["notes", "note", "notes"],
  ["attachments", "attachment", "attachments"],
];

/** "3 actions, 2 photos and 1 note" — the kinds that aren't none; "" when nothing names the zone. */
export function zoneCountsText(counts: ZoneCounts, joiner: "list" | "dots" = "list"): string {
  const parts = COUNT_WORDS.filter(([key]) => counts[key] > 0).map(
    ([key, one, many]) => `${counts[key]} ${counts[key] === 1 ? one : many}`,
  );
  if (joiner === "dots") return parts.join(" · ");
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** "2 acres", "0.5 acres", "1 acre". */
export function acresText(acres: number): string {
  return `${Number(acres.toFixed(2))} ${acres === 1 ? "acre" : "acres"}`;
}
