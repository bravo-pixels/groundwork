import { describe, expect, it } from "vitest";
import { newAction } from "@/lib/schema/actions";
import type { Goal } from "@/lib/schema/goals";
import { newPhotoPoint } from "@/lib/schema/photoPoints";
import { actionsInZone, goalsThroughActions, pointsInZone, zoneCounts, zoneCountsText, zonePath } from "./zoneLinks";

const goal = (id: string): Goal => ({ id, text: id, from: [] });

describe("a zone's related items", () => {
  const fence = { ...newAction("Fence the creek"), zoneIds: ["creek", "pasture"], goalIds: ["g-creek"] };
  const oaks = { ...newAction("Release the oaks"), zoneIds: ["oak"], goalIds: ["g-oaks", "g-creek"] };
  const lane = { ...newAction("Clear the lane"), zoneIds: [], goalIds: ["g-oaks"] };
  const actions = [fence, oaks, lane];

  it("finds the actions naming the zone, in plan order", () => {
    expect(actionsInZone(actions, "creek")).toEqual([fence]);
    expect(actionsInZone([oaks, fence], "oak")).toEqual([oaks]);
    expect(actionsInZone(actions, "home")).toEqual([]);
  });

  it("finds the goals those actions serve, once each, in the Goals page's order", () => {
    const goals = [goal("g-oaks"), goal("g-house"), goal("g-creek")];
    expect(goalsThroughActions(goals, [fence, oaks]).map((g) => g.id)).toEqual(["g-oaks", "g-creek"]);
    expect(goalsThroughActions(goals, [])).toEqual([]);
  });

  it("ignores a goal id that's no longer a goal", () => {
    expect(goalsThroughActions([goal("g-oaks")], [{ ...lane, goalIds: ["gone", "g-oaks"] }]).map((g) => g.id)).toEqual(["g-oaks"]);
  });

  it("finds the photo points in the zone", () => {
    const gate = { ...newPhotoPoint("North gate"), zoneIds: ["pasture", "oak"] };
    const crossing = { ...newPhotoPoint("Creek crossing"), zoneIds: ["creek"] };
    expect(pointsInZone([gate, crossing], "oak")).toEqual([gate]);
    expect(pointsInZone([gate, crossing], "home")).toEqual([]);
  });

  it("has a page under Map and zones", () => {
    expect(zonePath("zone-oak")).toBe("/map/zones/zone-oak");
  });
});

describe("what names a zone, counted", () => {
  const plan = {
    actions: [{ ...newAction("Fence"), zoneIds: ["creek"] }, { ...newAction("Thin"), zoneIds: ["oak", "creek"] }],
    points: [{ ...newPhotoPoint("Crossing"), zoneIds: ["creek"] }],
    photos: [{ places: ["zone:creek", "description"] }, { places: ["zone:oak"] }],
    notes: [{ places: ["zone:creek"] }, { places: ["point:x"] }],
    attachments: [],
  };

  it("counts each kind of item naming the zone", () => {
    expect(zoneCounts("creek", plan)).toEqual({ actions: 2, points: 1, photos: 1, notes: 1, attachments: 0 });
    expect(zoneCounts("home", plan)).toEqual({ actions: 0, points: 0, photos: 0, notes: 0, attachments: 0 });
  });

  it("says the counts in words, leaving out what's none", () => {
    const counts = { actions: 3, points: 0, photos: 2, notes: 1, attachments: 0 };
    expect(zoneCountsText(counts)).toBe("3 actions, 2 photos and 1 note");
    expect(zoneCountsText(counts, "dots")).toBe("3 actions · 2 photos · 1 note");
    expect(zoneCountsText({ ...counts, actions: 0, photos: 0 })).toBe("1 note");
    expect(zoneCountsText({ actions: 1, points: 1, photos: 0, notes: 0, attachments: 0 })).toBe("1 action and 1 photo point");
    expect(zoneCountsText({ actions: 0, points: 0, photos: 0, notes: 0, attachments: 0 })).toBe("");
  });
});
