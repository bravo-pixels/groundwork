import { describe, expect, it } from "vitest";
import { acreageBreakdownTotal, EMPTY_ACREAGE_BREAKDOWN, PropertySchema } from "./property";

const VALID_PROPERTY = {
  schemaVersion: 1,
  id: "a1b2",
  name: "Cedar Creek Ranch",
  address: "123 County Rd",
  county: "Benton",
  acreage: 42.5,
  zoning: "EFU",
  specialAssessments: "Farm Use",
  notes: "Old barn on the north side.",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("PropertySchema", () => {
  it("accepts a fully filled-out property", () => {
    expect(PropertySchema.safeParse(VALID_PROPERTY).success).toBe(true);
  });

  it("accepts blank optional fields and a null acreage — nothing but a name is required", () => {
    const result = PropertySchema.safeParse({
      ...VALID_PROPERTY,
      address: "",
      county: "",
      acreage: null,
      zoning: "",
      specialAssessments: "",
      notes: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty name", () => {
    const result = PropertySchema.safeParse({ ...VALID_PROPERTY, name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a missing name", () => {
    const withoutName: Record<string, unknown> = { ...VALID_PROPERTY };
    delete withoutName.name;
    expect(PropertySchema.safeParse(withoutName).success).toBe(false);
  });

  it("rejects a negative acreage", () => {
    const result = PropertySchema.safeParse({ ...VALID_PROPERTY, acreage: -5 });
    expect(result.success).toBe(false);
  });

  it("rejects a non-numeric acreage", () => {
    const result = PropertySchema.safeParse({ ...VALID_PROPERTY, acreage: "42.5" });
    expect(result.success).toBe(false);
  });

  it("rejects a schemaVersion other than 1", () => {
    const result = PropertySchema.safeParse({ ...VALID_PROPERTY, schemaVersion: 2 });
    expect(result.success).toBe(false);
  });

  it("loads a property.json written before the cover and property-information fields existed", () => {
    // VALID_PROPERTY is exactly the original schemaVersion-1 shape.
    const result = PropertySchema.safeParse(VALID_PROPERTY);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.cover).toEqual({ ownerName: "", mailingAddress: "", email: "", planDate: null });
    expect(result.data.legalDescription).toBe("");
    expect(result.data.location).toBe("");
    expect(result.data.fireProtectionDistrict).toBe("");
    expect(result.data.acreageBreakdown).toEqual(EMPTY_ACREAGE_BREAKDOWN);
    expect(result.data.acreageFromZones).toBe(false);
    expect(result.data.assessments).toEqual([]);
    // ...and nothing it already had changes.
    expect(result.data).toMatchObject(VALID_PROPERTY);
  });

  it("accepts the template's full cover page and property information", () => {
    const result = PropertySchema.safeParse({
      ...VALID_PROPERTY,
      cover: {
        ownerName: "Eric and Emma Keys",
        mailingAddress: "PO Box 12, Ruch OR",
        email: "keys@example.com",
        planDate: { year: 2026, season: "fall" },
      },
      legalDescription: "T38S R3W Sec 12, tax lot 400",
      location: "Butler Creek Watershed",
      acreageBreakdown: { ...EMPTY_ACREAGE_BREAKDOWN, homeSite: 2, forestWoodland: 30.5 },
      fireProtectionDistrict: "Applegate Valley Fire District",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a negative acreage line", () => {
    const result = PropertySchema.safeParse({
      ...VALID_PROPERTY,
      acreageBreakdown: { ...EMPTY_ACREAGE_BREAKDOWN, irrigated: -1 },
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid plan date on the cover", () => {
    const result = PropertySchema.safeParse({
      ...VALID_PROPERTY,
      cover: { ownerName: "", mailingAddress: "", email: "", planDate: { year: 2026, month: 2, day: 30 } },
    });
    expect(result.success).toBe(false);
  });
});

describe("acreageBreakdownTotal", () => {
  it("is null when no line has been filled in", () => {
    expect(acreageBreakdownTotal(EMPTY_ACREAGE_BREAKDOWN)).toBeNull();
  });

  it("adds only the lines that have been filled in, counting a real 0", () => {
    expect(
      acreageBreakdownTotal({ ...EMPTY_ACREAGE_BREAKDOWN, homeSite: 2, oakHabitats: 0, other: 3.5 }),
    ).toBe(5.5);
  });
});
