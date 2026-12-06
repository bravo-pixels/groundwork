import { ActionsSchema, emptyMonitoring } from "../actions";
import { PhotoSchema } from "../photo";
import { PhotoPointsSchema } from "../photoPoints";
import { actionsPath, photoPointsPath, photosDir } from "../planPaths";
import { formatPlanDate, planDateSortKey, PlanDateSchema } from "../planDate";
import { isRecord, type MigrationFiles, type MigrationWrite, type PropertyMigration } from "./migration";

type Json = Record<string, unknown>;

interface Sidecar {
  path: string;
  json: Json;
  id: string;
  places: string[];
  role: unknown;
  sortKey: string;
  addedAt: string;
}

/** An action that gets its own photo point, and the pair the point starts with. */
interface Conversion {
  action: Json;
  actionId: string;
  pointId: string;
  /** Already in photo-points.json: an earlier run made it and stopped part-way. */
  pointExists: boolean;
  before: Sidecar | null;
  after: Sidecar | null;
}

const FILES = { actions: actionsPath, points: photoPointsPath };

function sidecars(files: MigrationFiles, propertyId: string): Sidecar[] {
  const folder = `${photosDir(propertyId)}/`;
  const found: Sidecar[] = [];
  for (const [path, json] of files) {
    if (!path.startsWith(folder) || !isRecord(json) || typeof json.id !== "string") continue;
    const takenOn = PlanDateSchema.safeParse(json.takenOn);
    found.push({
      path,
      json,
      id: json.id,
      places: Array.isArray(json.places) ? json.places.filter((p): p is string => typeof p === "string") : [],
      role: json.role,
      sortKey: takenOn.success ? planDateSortKey(takenOn.data) : "",
      addedAt: typeof json.addedAt === "string" ? json.addedAt : "",
    });
  }
  return found;
}

/** Oldest first, as `oldestFirst` in the photos feature orders an action's photos: undated ones first. */
function oldestFirst(photos: Sidecar[]): Sidecar[] {
  return [...photos].sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey < b.sortKey ? -1 : 1;
    return a.addedAt < b.addedAt ? -1 : a.addedAt > b.addedAt ? 1 : 0;
  });
}

/** The pair an action showed before this migration (`beforeAndAfter`, src/features/actions/monitoring.ts). */
function shownPair(photos: Sidecar[]): { before: Sidecar | null; after: Sidecar | null } {
  const markedBefore = photos.find((photo) => photo.role === "before") ?? null;
  const markedAfter = [...photos].reverse().find((photo) => photo.role === "after") ?? null;
  const before = markedBefore ?? photos.find((photo) => photo.id !== markedAfter?.id && photo.role !== "after") ?? null;
  const after =
    markedAfter ?? [...photos].reverse().find((photo) => photo.id !== before?.id && photo.role !== "before") ?? null;
  return { before, after };
}

/** The property these files belong to, from their paths; `null` when none were found. */
function propertyIdOf(files: MigrationFiles): string | null {
  for (const path of files.keys()) {
    const match = /^properties\/([^/]+)\//.exec(path);
    if (match) return match[1]!;
  }
  return null;
}

function actionsOf(files: MigrationFiles, propertyId: string): Json[] {
  const json = files.get(FILES.actions(propertyId));
  if (!isRecord(json) || !Array.isArray(json.actions)) return [];
  return json.actions.filter((action): action is Json => isRecord(action) && typeof action.id === "string");
}

function pointsOf(files: MigrationFiles, propertyId: string): Json[] {
  const json = files.get(FILES.points(propertyId));
  if (!isRecord(json) || !Array.isArray(json.points)) return [];
  return json.points.filter(isRecord);
}

function watchedIds(action: Json): string[] {
  const monitoring = isRecord(action.monitoring) ? action.monitoring : null;
  return Array.isArray(monitoring?.pointIds) ? monitoring.pointIds.filter((id): id is string => typeof id === "string") : [];
}

/** A photo point id made from the action's, so running this twice makes the same point. */
export function actionPointId(actionId: string): string {
  return `action-${actionId.replace(/[^A-Za-z0-9_-]/g, "-")}`;
}

/** The actions whose before and after become a photo point. */
function conversions(files: MigrationFiles, propertyId: string): Conversion[] {
  const photos = sidecars(files, propertyId);
  const points = pointsOf(files, propertyId);
  const result: Conversion[] = [];
  for (const action of actionsOf(files, propertyId)) {
    const actionId = action.id as string;
    const pointId = actionPointId(actionId);
    const existing = points.find((point) => point.id === pointId);
    const own = oldestFirst(photos.filter((photo) => photo.places.includes(`action:${actionId}`)));
    if (existing) {
      // An earlier run made the point and stopped. Its saved pair is the one to finish with; a
      // point with one photo saved none, and that photo still has its mark or is already on it.
      const compare = isRecord(existing.compare) ? existing.compare : null;
      const byId = (id: unknown) => photos.find((photo) => photo.id === id) ?? null;
      const pair = compare ? { before: byId(compare.from), after: byId(compare.to) } : shownPair(own);
      result.push({ action, actionId, pointId, pointExists: true, ...pair });
      continue;
    }
    if (own.length === 0) continue;
    const { before, after } = shownPair(own);
    const watched = watchedIds(action).map((id) => `point:${id}`);
    const atWatchedPoint = (photo: Sidecar | null) => !photo || photo.places.some((p) => watched.includes(p));
    if (atWatchedPoint(before) && atWatchedPoint(after)) continue;
    result.push({ action, actionId, pointId, pointExists: false, before, after });
  }
  return result;
}

function dateOf(photo: Sidecar): string {
  const takenOn = PlanDateSchema.safeParse(photo.json.takenOn);
  return takenOn.success ? formatPlanDate(takenOn.data) : "date not known";
}

const SUMMARY = "Priority actions: an action's before and after now come from a photo point.";

/**
 * An action's before and after come from a photo point (decided 2026-12-05,
 * docs/photos.md, *Simpler photos*), so `role` comes off every photo. Each
 * action whose before and after aren't already at a point it's watched from
 * gets a point of its own, named after it, in its zones, holding that pair.
 * Written in this order — photo points, actions, then photos — so a run
 * stopped part-way finishes the same way: the point, once made, keeps the pair.
 */
export const actionPhotoPoints: PropertyMigration = {
  kind: "property",
  id: "2026-12-action-photo-points",
  paths: (propertyId) => [FILES.actions(propertyId), FILES.points(propertyId)],
  folders: (propertyId) => [photosDir(propertyId)],
  needed(files) {
    const propertyId = propertyIdOf(files);
    return propertyId !== null && sidecars(files, propertyId).some((photo) => "role" in photo.json);
  },
  describe(files) {
    const propertyId = propertyIdOf(files);
    const items = (propertyId === null ? [] : conversions(files, propertyId)).map(({ action, before, after }) => {
      const title = String(action.title);
      if (before && after) {
        return `“${title}”: its before and after (${dateOf(before)}, ${dateOf(after)}) become a new photo point, “${title}”.`;
      }
      const only = before ?? after;
      return only
        ? `“${title}”: its photo (${dateOf(only)}) starts a new photo point, “${title}”.`
        : `“${title}” gets a new photo point, “${title}”.`;
    });
    const summary =
      items.length === 0
        ? `${SUMMARY} Yours already do, so only the old Before and After marks on photos are removed.`
        : `${SUMMARY} ${items.length === 1 ? "This action gets one" : `These ${items.length} actions get one`}, holding the photos it shows today. The photos stay on the action too.`;
    return { summary, items };
  },
  apply(files) {
    const propertyId = propertyIdOf(files);
    const writes: MigrationWrite[] = [];
    const found = propertyId === null ? [] : conversions(files, propertyId);

    const actionsFile = propertyId === null ? undefined : files.get(FILES.actions(propertyId));
    if (propertyId !== null && isRecord(actionsFile) && found.length > 0) {
      const toMake = found.filter((c) => !c.pointExists);
      if (toMake.length > 0) {
        const pointsFile = files.get(FILES.points(propertyId));
        const base = isRecord(pointsFile)
          ? pointsFile
          : { schemaVersion: 1, points: [], updatedAt: actionsFile.updatedAt };
        const made = toMake.map(({ action, pointId, before, after }) => ({
          id: pointId,
          name: String(action.title),
          marker: "",
          facing: "",
          zoneIds: Array.isArray(action.zoneIds) ? action.zoneIds : [],
          notes: "",
          compare: before && after ? { from: before.id, to: after.id } : null,
          retakeEach: [],
          reminderDone: null,
        }));
        writes.push({
          path: FILES.points(propertyId),
          schema: PhotoPointsSchema,
          json: { ...base, points: [...(Array.isArray(base.points) ? base.points : []), ...made] },
        });
      }

      const linked = new Map(found.map((c) => [c.actionId, c.pointId]));
      const unlinked = (action: Json) => {
        const pointId = linked.get(action.id as string);
        return pointId !== undefined && !watchedIds(action).includes(pointId);
      };
      if (actionsOf(files, propertyId).some(unlinked)) {
        writes.push({
          path: FILES.actions(propertyId),
          schema: ActionsSchema,
          json: {
            ...actionsFile,
            actions: (Array.isArray(actionsFile.actions) ? actionsFile.actions : []).map((action) => {
              if (!isRecord(action) || !unlinked(action)) return action;
              const monitoring = isRecord(action.monitoring) ? action.monitoring : emptyMonitoring();
              return { ...action, monitoring: { ...monitoring, pointIds: [linked.get(action.id as string)!, ...watchedIds(action)] } };
            }),
          },
        });
      }
    }

    // The pair's photos join their new point; every photo loses its mark.
    const joins = new Map<string, string[]>();
    for (const { pointId, before, after } of found) {
      for (const photo of [before, after]) {
        if (photo) joins.set(photo.id, [...(joins.get(photo.id) ?? []), `point:${pointId}`]);
      }
    }
    for (const { path, json } of propertyId === null ? [] : sidecars(files, propertyId)) {
      const id = typeof json.id === "string" ? json.id : "";
      const places = Array.isArray(json.places) ? json.places : [];
      const adding = (joins.get(id) ?? []).filter((p) => !places.includes(p));
      if (!("role" in json) && adding.length === 0) continue;
      const next: Json = { ...json, places: [...places, ...adding] };
      delete next.role;
      writes.push({ path, schema: PhotoSchema, json: next });
    }
    return writes;
  },
};
