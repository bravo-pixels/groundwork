import { describe, expect, it } from "vitest";
import { emptyZones, ZonesSchema, zonesAcreageTotal } from "./zones";

const ZONE = { id: "z1", name: "North field", acres: 12, landType: null, description: "Dry pasture." };

describe("ZonesSchema", () => {
  it("accepts a list of zones", () => {
    const result = ZonesSchema.safeParse({ ...emptyZones(), zones: [ZONE, { ...ZONE, id: "z2", acres: null }] });
    expect(result.success).toBe(true);
  });

  it("loads a zone saved before land types, as not set, and rejects a made-up one", () => {
    const old = { id: ZONE.id, name: ZONE.name, acres: ZONE.acres, description: ZONE.description };
    expect(ZonesSchema.parse({ ...emptyZones(), zones: [old] }).zones[0]).toEqual(ZONE);
    expect(ZonesSchema.safeParse({ ...emptyZones(), zones: [{ ...ZONE, landType: "swamp" }] }).success).toBe(false);
  });

  it("has a valid empty state", () => {
    expect(ZonesSchema.safeParse(emptyZones()).success).toBe(true);
  });

  it("rejects a zone with no name", () => {
    expect(ZonesSchema.safeParse({ ...emptyZones(), zones: [{ ...ZONE, name: "" }] }).success).toBe(false);
  });

  it("rejects two zones with the same id, which later plan items couldn't tell apart", () => {
    expect(ZonesSchema.safeParse({ ...emptyZones(), zones: [ZONE, ZONE] }).success).toBe(false);
  });
});

describe("zonesAcreageTotal", () => {
  it("adds only the zones with acres entered", () => {
    expect(zonesAcreageTotal([{ acres: 12 }, { acres: null }, { acres: 2.5 }])).toBe(14.5);
  });

  it("is null when no zone has acres yet", () => {
    expect(zonesAcreageTotal([{ acres: null }])).toBeNull();
    expect(zonesAcreageTotal([])).toBeNull();
  });
});
