import { describe, expect, it } from "vitest";
import type { Zone } from "@/lib/schema/zones";
import { acreageFromZones, zoneAcreageNotes } from "./acreageLines";

function zone(name: string, acres: number | null, landType: Zone["landType"]): Zone {
  return { id: name, name, acres, landType, description: "" };
}

describe("acreageFromZones", () => {
  it("adds up each land type's zones, leaving out zones with none", () => {
    const zones = [zone("Riparian", 1, "forestWoodland"), zone("Mixed Forest", 2.86, "forestWoodland"), zone("Barn", 5, null)];
    const lines = acreageFromZones(zones);
    const forest = lines.find((line) => line.key === "forestWoodland")!;
    expect(forest.acres).toBe(3.86);
    expect(forest.zones.map((z) => z.name)).toEqual(["Riparian", "Mixed Forest"]);
    expect(lines.filter((line) => line.key !== "forestWoodland").every((line) => line.acres === null)).toBe(true);
  });

  it("is null, not 0, for a line whose zones have no acres, and keeps a real 0", () => {
    const lines = acreageFromZones([zone("Hay", null, "irrigated"), zone("Yard", 0, "homeSite")]);
    expect(lines.find((line) => line.key === "irrigated")).toMatchObject({ acres: null, zones: [{ name: "Hay" }] });
    expect(lines.find((line) => line.key === "homeSite")!.acres).toBe(0);
  });

  it("adds decimals without stray digits", () => {
    expect(acreageFromZones([zone("a", 0.1, "other"), zone("b", 0.2, "other")])[5]!.acres).toBe(0.3);
  });
});

describe("zoneAcreageNotes", () => {
  it("says nothing when the zones match the total", () => {
    expect(zoneAcreageNotes([zone("a", 0.1, "other"), zone("b", 0.2, "other")], 0.3)).toEqual([]);
    expect(zoneAcreageNotes([], 40)).toEqual([]);
  });

  it("names zones with no land type or no acres", () => {
    expect(zoneAcreageNotes([zone("Creek", 1, null), zone("Hay", null, "irrigated")], 1)).toEqual([
      "Not counted above, because it has no land type: Creek.",
      "No acres entered yet: Hay.",
    ]);
  });

  it("compares every zone with acres to the total, land type or not", () => {
    const zones = [zone("a", 30, "other"), zone("b", 2, "other")];
    expect(zoneAcreageNotes(zones, 38)).toEqual(["6 acres aren't in a zone yet."]);
    expect(zoneAcreageNotes(zones, 33)).toEqual(["1 acre isn't in a zone yet."]);
    expect(zoneAcreageNotes(zones, 30)).toEqual(["Your zones add up to 32 acres, more than the 30 total."]);
    expect(zoneAcreageNotes(zones, null)).toEqual(["Your zones add up to 32 acres."]);
    expect(zoneAcreageNotes([zone("c", 2, null)], 3)).toContain("1 acre isn't in a zone yet.");
  });
});
