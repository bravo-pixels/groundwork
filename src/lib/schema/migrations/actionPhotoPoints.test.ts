import { describe, expect, it } from "vitest";
import { ActionsSchema, newAction } from "../actions";
import { PhotoPointsSchema } from "../photoPoints";
import { actionPhotoPoints, actionPointId } from "./actionPhotoPoints";
import type { MigrationFiles } from "./migration";

const at = "2026-11-05T12:00:00.000Z";
const ACTIONS = "properties/p1/actions.json";
const POINTS = "properties/p1/photo-points.json";
const sidecarPath = (id: string) => `properties/p1/photos/${id}.json`;

function action(id: string, title: string, extra: { zoneIds?: string[]; pointIds?: string[] } = {}) {
  const made = newAction(title, { id, createdAt: at, updatedAt: at, status: "done" });
  return {
    ...made,
    zoneIds: extra.zoneIds ?? [],
    monitoring: { ...made.monitoring, pointIds: extra.pointIds ?? [] },
  };
}

function photo(id: string, places: string[], takenOn: object | null, role: "before" | "after" | null = null) {
  return {
    schemaVersion: 1,
    id,
    file: `${id}.jpg`,
    takenOn,
    caption: "",
    places,
    role,
    addedAt: at,
  };
}

function point(id: string, name: string, compare: { from: string; to: string } | null = null) {
  return { id, name, marker: "", facing: "", zoneIds: [], notes: "", compare, retakeEach: [], reminderDone: null };
}

function files(actions: object[], photos: ReturnType<typeof photo>[], points: object[] | null = []): Map<string, unknown> {
  const map = new Map<string, unknown>([[ACTIONS, { schemaVersion: 1, actions, updatedAt: at }]]);
  if (points) map.set(POINTS, { schemaVersion: 1, points, updatedAt: at });
  for (const p of photos) map.set(sidecarPath(p.id), p);
  return map;
}

/** What the files look like after the writes. */
function afterWrites(before: MigrationFiles): Map<string, unknown> {
  const result = new Map(before);
  for (const write of actionPhotoPoints.apply(before)) result.set(write.path, write.json);
  return result;
}

const pointsIn = (result: Map<string, unknown>) => (result.get(POINTS) as { points: { id: string; name: string; compare: unknown; zoneIds: string[] }[] }).points;
const actionIn = (result: Map<string, unknown>, id: string) =>
  (result.get(ACTIONS) as { actions: { id: string; monitoring: { pointIds: string[] } }[] }).actions.find((a) => a.id === id)!;
const sidecarIn = (result: Map<string, unknown>, id: string) => result.get(sidecarPath(id)) as Record<string, unknown>;

// Fence: three photos, the middle one marked Before. Shown today: b2 (marked) and f3 (latest).
const FENCE = files(
  [action("a1", "Fence the creek", { zoneIds: ["creek"] })],
  [
    photo("f1", ["action:a1"], { year: 2025, month: 3 }),
    photo("f2", ["action:a1", "zone:creek"], { year: 2025, month: 5 }, "before"),
    photo("f3", ["action:a1"], { year: 2026, month: 9 }),
  ],
);

describe("2026-12-action-photo-points", () => {
  it("is needed while any photo has a mark key, even an empty one", () => {
    expect(actionPhotoPoints.needed(FENCE)).toBe(true);
    expect(actionPhotoPoints.needed(files([], [photo("x", [], null)]))).toBe(true);
  });

  it("isn't needed once the marks are gone, or with no photos", () => {
    expect(actionPhotoPoints.needed(afterWrites(FENCE))).toBe(false);
    expect(actionPhotoPoints.needed(files([action("a1", "Fence")], []))).toBe(false);
    expect(actionPhotoPoints.needed(new Map())).toBe(false);
  });

  it("makes a point named after the action, in its zones, holding the pair it shows today", () => {
    const result = afterWrites(FENCE);
    expect(pointsIn(result)).toEqual([
      { ...point(actionPointId("a1"), "Fence the creek", { from: "f2", to: "f3" }), zoneIds: ["creek"] },
    ]);
    expect(PhotoPointsSchema.safeParse(result.get(POINTS)).success).toBe(true);
  });

  it("puts the point first on the action, keeping the points it had", () => {
    const withPoint = files(
      [action("a1", "Fence the creek", { pointIds: ["gate"] })],
      [photo("f1", ["action:a1"], { year: 2025 }), photo("f2", ["action:a1"], { year: 2026 })],
      [point("gate", "Gate")],
    );
    const result = afterWrites(withPoint);
    expect(actionIn(result, "a1").monitoring.pointIds).toEqual([actionPointId("a1"), "gate"]);
    expect(ActionsSchema.safeParse(result.get(ACTIONS)).success).toBe(true);
    expect(pointsIn(result).map((p) => p.id)).toEqual(["gate", actionPointId("a1")]);
  });

  it("adds the pair to the point, keeps them on the action, and takes every mark off", () => {
    const result = afterWrites(FENCE);
    expect(sidecarIn(result, "f2").places).toEqual(["action:a1", "zone:creek", `point:${actionPointId("a1")}`]);
    expect(sidecarIn(result, "f3").places).toEqual(["action:a1", `point:${actionPointId("a1")}`]);
    expect(sidecarIn(result, "f1").places).toEqual(["action:a1"]);
    for (const id of ["f1", "f2", "f3"]) expect("role" in sidecarIn(result, id)).toBe(false);
  });

  it("uses the earliest and latest when nothing is marked", () => {
    const plain = files(
      [action("a1", "Fence")],
      [photo("late", ["action:a1"], { year: 2026 }), photo("early", ["action:a1"], { year: 2020 }), photo("mid", ["action:a1"], { year: 2023 })],
    );
    expect(pointsIn(afterWrites(plain))[0]!.compare).toEqual({ from: "early", to: "late" });
  });

  it("starts a point with an action's only photo, leaving the pair for the app to pick", () => {
    const one = files([action("a1", "Fence")], [photo("only", ["action:a1"], { year: 2026 })]);
    const result = afterWrites(one);
    expect(pointsIn(result)[0]!.compare).toBeNull();
    expect(sidecarIn(result, "only").places).toEqual(["action:a1", `point:${actionPointId("a1")}`]);
  });

  it("skips an action whose pair is already at a point it's watched from", () => {
    const watched = files(
      [action("a1", "Fence", { pointIds: ["gate"] })],
      [photo("f1", ["action:a1", "point:gate"], { year: 2025 }), photo("f2", ["action:a1", "point:gate"], { year: 2026 })],
      [point("gate", "Gate")],
    );
    const writes = actionPhotoPoints.apply(watched);
    expect(writes.map((w) => w.path)).toEqual([sidecarPath("f1"), sidecarPath("f2")]);
    expect(actionPhotoPoints.describe(watched)).toEqual({
      summary: expect.stringMatching(/Yours already do, so only the old Before and After marks/),
      items: [],
    });
  });

  it("leaves actions with no photos alone, and makes photo-points.json when there was none", () => {
    const result = afterWrites(files([action("a1", "Fence"), action("a2", "Roof")], [photo("f1", ["action:a1"], null)], null));
    expect(pointsIn(result).map((p) => p.name)).toEqual(["Fence"]);
    expect(actionIn(result, "a2").monitoring.pointIds).toEqual([]);
    expect(PhotoPointsSchema.safeParse(result.get(POINTS)).success).toBe(true);
  });

  it("writes points, then actions, then photos", () => {
    const paths = actionPhotoPoints.apply(FENCE).map((w) => w.path);
    expect(paths.slice(0, 2)).toEqual([POINTS, ACTIONS]);
    expect(paths.slice(2).every((path) => path.includes("/photos/"))).toBe(true);
  });

  it("finishes the same way after stopping part-way, and makes no second point", () => {
    // Stopped after the points and actions were written, before any photo.
    const writes = actionPhotoPoints.apply(FENCE);
    const partial = new Map(FENCE);
    for (const write of writes.slice(0, 2)) partial.set(write.path, write.json);
    // The marks are lost on f2 if its photo was written, but the point keeps the pair.
    partial.set(sidecarPath("f2"), writes.find((w) => w.path === sidecarPath("f2"))!.json);

    const finished = afterWrites(partial);
    expect(finished).toEqual(afterWrites(FENCE));
    expect(pointsIn(finished)).toHaveLength(1);
  });

  it("changes nothing the second time, and doesn't change the files it's given", () => {
    const before = structuredClone([...FENCE]);
    const once = afterWrites(FENCE);
    expect([...FENCE]).toEqual(before);
    expect(actionPhotoPoints.apply(once)).toEqual([]);
  });

  it("names each action and its new point, with the pair's dates", () => {
    const change = actionPhotoPoints.describe(FENCE);
    expect(change.summary).toMatch(/This action gets one/);
    expect(change.items).toEqual([
      "“Fence the creek”: its before and after (May 2025, September 2026) become a new photo point, “Fence the creek”.",
    ]);
  });

  it("makes a point id that fits, whatever the action's id", () => {
    expect(actionPointId("3f2a-9c1e")).toBe("action-3f2a-9c1e");
    expect(actionPointId("a.b c")).toBe("action-a-b-c");
  });
});
