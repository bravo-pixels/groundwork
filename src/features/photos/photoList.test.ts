import { describe, expect, it } from "vitest";
import type { Photo } from "@/lib/schema/photo";
import { newAction } from "@/lib/schema/actions";
import { newNote } from "@/lib/schema/notes";
import { newPhotoPoint } from "@/lib/schema/photoPoints";
import {
  byYear,
  choosePair,
  comparePair,
  isNotPlaced,
  NOT_PLACED,
  newestFirst,
  newPointPath,
  oldestFirst,
  photosAtAGlance,
  photosAtPoint,
  photosWhere,
  placesWithPhotos,
  placeChoices,
  placeInfo,
  pointSummary,
  readNewPointRequest,
  timeLabel,
  type PlaceContext,
} from "./photoList";

function photo(id: string, takenOn: Photo["takenOn"], addedAt = "2026-10-26T00:00:00.000Z"): Photo {
  return { schemaVersion: 1, id, file: `${id}.jpg`, takenOn, caption: "", places: [], tags: [], addedAt };
}

const CONTEXT: PlaceContext = {
  points: [{ ...newPhotoPoint("North gate"), id: "north-gate" }],
  zones: [{ id: "z1", name: "Home site", acres: null, landType: null, description: "" }],
  assessments: ["forests"],
  actions: [],
  notes: [],
};

describe("ordering photos", () => {
  const old = photo("old", { year: 1952 });
  const summer = photo("summer", { year: 2026, season: "summer" });
  const october = photo("october", { year: 2026, month: 10, day: 14 });
  const undated = photo("undated", null);

  it("puts the newest first and photos with no date last", () => {
    expect(newestFirst([old, undated, summer, october]).map((p) => p.id)).toEqual(["october", "summer", "old", "undated"]);
  });

  it("reads oldest first for a photo point's record", () => {
    expect(oldestFirst([old, october, undated]).map((p) => p.id)).toEqual(["undated", "old", "october"]);
  });

  it("breaks a tie by when the photo was added", () => {
    const first = photo("first", { year: 2026 }, "2026-10-01T00:00:00.000Z");
    const second = photo("second", { year: 2026 }, "2026-10-02T00:00:00.000Z");
    expect(newestFirst([first, second]).map((p) => p.id)).toEqual(["second", "first"]);
  });

  it("groups photos under their year", () => {
    expect(byYear([old, undated, summer, october]).map((g) => [g.heading, g.photos.map((p) => p.id)])).toEqual([
      ["2026", ["october", "summer"]],
      ["1952", ["old"]],
      ["Date not known", ["undated"]],
    ]);
  });
});

describe("places", () => {
  it("names each kind of place and links to it", () => {
    expect(placeInfo("point:north-gate", CONTEXT)).toMatchObject({ label: "North gate (photo point)", to: "/photos/north-gate" });
    expect(placeInfo("description", CONTEXT)).toMatchObject({ label: "Property description", to: "/description" });
    expect(placeInfo("zone:z1", CONTEXT)).toMatchObject({ label: "Home site (zone)", to: "/map/zones/z1" });
    expect(placeInfo("assessment:forests", CONTEXT)?.to).toBe("/assessments/forests/summary");
    const context = {
      ...CONTEXT,
      actions: [newAction("Plant oaks", { id: "a1" })],
      notes: [newNote({ id: "n1", date: { year: 2026, month: 5, day: 2 } }), newNote({ id: "n2" })],
    };
    expect(placeInfo("action:a1", context)).toMatchObject({ label: "Plant oaks (action)", to: "/actions/a1" });
    expect(placeInfo("note:n1", context)).toMatchObject({ label: "Field note, May 2, 2026", to: "/notes" });
    expect(placeInfo("note:n2", context)?.label).toBe("Field note");
    // Notes aren't offered as places to tick — a photo joins a note from the note.
    expect(placeChoices(context).map((info) => info.place)).not.toContain("note:n1");
  });

  it("leaves out places that are gone or unknown", () => {
    expect(placeInfo("zone:gone", CONTEXT)).toBeNull();
    expect(placeInfo("assessment:wildlife", CONTEXT)).toBeNull(); // not chosen for this property
    expect(placeInfo("action:a1", CONTEXT)).toBeNull(); // no such action
    expect(placeInfo("note:n1", CONTEXT)).toBeNull(); // no such note
  });

  it("offers every place in the plan's order", () => {
    expect(placeChoices(CONTEXT).map((info) => info.place)).toEqual([
      "point:north-gate",
      "description",
      "zone:z1",
      "assessment:forests",
    ]);
  });
});

describe("photo points", () => {
  const GATE = { ...newPhotoPoint("North gate"), id: "north-gate" };
  const at = (id: string, takenOn: Photo["takenOn"]): Photo => ({ ...photo(id, takenOn), places: ["point:north-gate"] });
  const old = at("old", { year: 1952 });
  const mid = at("mid", { year: 1990, season: "summer" });
  const now = at("now", { year: 2026, month: 10 });

  it("finds a point's photos, oldest first", () => {
    const elsewhere = photo("elsewhere", { year: 2000 });
    expect(photosAtPoint([now, elsewhere, old, mid], "north-gate").map((p) => p.id)).toEqual(["old", "mid", "now"]);
  });

  it("compares the earliest and the latest unless the user chose a pair", () => {
    expect(comparePair(GATE, [old, mid, now])).toMatchObject({ from: { id: "old" }, to: { id: "now" } });
    const chosen = { ...GATE, compare: { from: "mid", to: "now" } };
    expect(comparePair(chosen, [old, mid, now])).toMatchObject({ from: { id: "mid" }, to: { id: "now" } });
  });

  it("keeps the other choice when a chosen photo has left the point", () => {
    const chosen = { ...GATE, compare: { from: "gone", to: "mid" } };
    expect(comparePair(chosen, [old, mid, now])).toMatchObject({ from: { id: "old" }, to: { id: "mid" } });
  });

  it("has only a before with one photo, even one that was the after", () => {
    expect(comparePair(GATE, [])).toEqual({ from: null, to: null });
    expect(comparePair({ ...GATE, compare: { from: "gone", to: "old" } }, [old])).toEqual({ from: old, to: null });
  });

  it("puts undated photos last, and picks them only when it has to", () => {
    const undated = at("undated", null);
    expect(photosAtPoint([undated, now, old], "north-gate").map((p) => p.id)).toEqual(["old", "now", "undated"]);
    expect(comparePair(GATE, [old, now, undated])).toEqual({ from: old, to: now });
    expect(comparePair(GATE, [old, undated])).toEqual({ from: old, to: undated });
    expect(comparePair({ ...GATE, compare: { from: "undated", to: "now" } }, [old, now, undated])).toEqual({ from: undated, to: now });
  });

  it("keeps photos of the same date in the order they were added", () => {
    const first = { ...now, id: "first", addedAt: "2026-10-26T00:00:01.000Z" };
    const second = { ...now, id: "second", addedAt: "2026-10-26T00:00:02.000Z" };
    expect(photosAtPoint([second, first], "north-gate").map((p) => p.id)).toEqual(["first", "second"]);
  });

  it("chooses one side, and swaps when the other side's photo is chosen", () => {
    const pair = { from: old, to: now };
    expect(choosePair(pair, "to", "mid")).toEqual({ from: "old", to: "mid" });
    expect(choosePair(pair, "to", "old")).toEqual({ from: "now", to: "old" });
    expect(choosePair(pair, "from", "now")).toEqual({ from: "now", to: "old" });
  });

  it("says how long after the first photo each was taken", () => {
    const start = at("start", { year: 2026, month: 11, day: 7 });
    const label = (takenOn: Photo["takenOn"]) => timeLabel(at("later", takenOn), start);
    expect(timeLabel(start, start)).toBe("Start");
    expect(label(null)).toBeNull();
    expect(label({ year: 2026, month: 11, day: 7 })).toBe("Same day");
    expect(label({ year: 2026, month: 11, day: 8 })).toBe("1 day later");
    expect(label({ year: 2027, month: 2, day: 7 })).toBe("3 months later");
    expect(label({ year: 2027, month: 10, day: 31 })).toBe("1 year later");
    expect(label({ year: 2028, month: 10, day: 31 })).toBe("2 years later");
    expect(label({ year: 2031, season: "fall" })).toBe("About 5 years later");
    expect(label({ year: 2026 })).toBe("About the same time");
    expect(label({ year: 2026, month: 11 })).toBe("About the same time");
    expect(timeLabel(now, old)).toBe("About 74 years later");
  });

  it("sums up a point's photos and the years they cover", () => {
    expect(pointSummary([])).toBe("No photos yet");
    expect(pointSummary([now])).toBe("1 photo, 2026");
    expect(pointSummary([old, mid, now, at("undated", null)])).toBe("4 photos, 1952–2026");
    expect(pointSummary([at("undated", null)])).toBe("1 photo");
  });
});

describe("photosAtAGlance", () => {
  it("counts points and photos and names the latest date", () => {
    const photos = [photo("a", { year: 1952 }), photo("b", { year: 2026, month: 10 }), photo("c", null)];
    expect(photosAtAGlance(4, photos)).toBe("4 photo points · 3 photos · latest October 2026");
    expect(photosAtAGlance(1, [photo("a", null)])).toBe("1 photo point · 1 photo");
    expect(photosAtAGlance(0, [])).toBeNull();
  });
});

describe("the link that opens Add photo point ready", () => {
  it("carries the zones and the action, and reads back only what exists", () => {
    const path = newPointPath({ zoneIds: ["home", "creek"], actionId: "a1" });
    expect(path).toBe("/photos?new-point&zones=home%2Ccreek&action=a1");
    const params = new URLSearchParams(path.split("?")[1]);
    expect(readNewPointRequest(params, ["home"], ["a1"])).toEqual({ zoneIds: ["home"], actionId: "a1" });
    expect(readNewPointRequest(params, [], [])).toEqual({ zoneIds: [], actionId: null });
  });

  it("is nothing without new-point, and needs no zones or action", () => {
    expect(readNewPointRequest(new URLSearchParams("zones=home"), ["home"], [])).toBeNull();
    expect(newPointPath({ zoneIds: [], actionId: null })).toBe("/photos?new-point");
    expect(readNewPointRequest(new URLSearchParams("new-point"), [], [])).toEqual({ zoneIds: [], actionId: null });
  });
});

describe("the Photos page's Where menu", () => {
  const placed = (id: string, places: string[]) => ({ ...photo(id, { year: 2026 }), places });
  const atGate = placed("gate", ["point:north-gate", "zone:z1"]);
  const atHome = placed("home", ["zone:z1"]);
  const loose = placed("loose", []);
  const orphan = placed("orphan", ["zone:gone"]);
  const all = [atGate, atHome, loose, orphan];

  it("counts a photo as not placed when it has no places, or only ones that are gone", () => {
    expect(all.filter((p) => isNotPlaced(p, CONTEXT)).map((p) => p.id)).toEqual(["loose", "orphan"]);
  });

  it("offers only the places that have photos, in the plan's order, with how many", () => {
    expect(placesWithPhotos(all, CONTEXT).map((info) => [info.label, info.count])).toEqual([
      ["North gate (photo point)", 1],
      ["Home site (zone)", 2],
    ]);
  });

  it("shows every photo, the ones not placed, or one place's", () => {
    const ids = (at: string) => photosWhere(all, at, CONTEXT).map((p) => p.id);
    expect(ids("")).toEqual(["gate", "home", "loose", "orphan"]);
    expect(ids(NOT_PLACED)).toEqual(["loose", "orphan"]);
    expect(ids("zone:z1")).toEqual(["gate", "home"]);
    expect(ids("point:north-gate")).toEqual(["gate"]);
  });
});
