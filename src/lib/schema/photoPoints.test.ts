import { describe, expect, it } from "vitest";
import { emptyPhotoPoints, newPhotoPoint, PhotoPointsSchema } from "./photoPoints";

const POINT = {
  id: "north-gate",
  name: "North gate",
  marker: "Capped rebar left of the gatepost",
  facing: "North, toward the oak",
  zoneIds: ["zone-pasture"],
  notes: "",
  compare: null,
};

describe("PhotoPointsSchema", () => {
  it("accepts a list of photo points", () => {
    const result = PhotoPointsSchema.safeParse({
      ...emptyPhotoPoints(),
      points: [POINT, { ...POINT, id: "creek", name: "Creek crossing", compare: { from: "a", to: "b" } }],
    });
    expect(result.success).toBe(true);
  });

  it("has a valid empty state, and a new point is valid", () => {
    expect(PhotoPointsSchema.safeParse(emptyPhotoPoints()).success).toBe(true);
    expect(PhotoPointsSchema.safeParse({ ...emptyPhotoPoints(), points: [newPhotoPoint("Barn")] }).success).toBe(true);
  });

  it("rejects a point with no name", () => {
    expect(PhotoPointsSchema.safeParse({ ...emptyPhotoPoints(), points: [{ ...POINT, name: "" }] }).success).toBe(false);
  });

  it("rejects two points with the same id, which photos couldn't tell apart", () => {
    expect(PhotoPointsSchema.safeParse({ ...emptyPhotoPoints(), points: [POINT, POINT] }).success).toBe(false);
  });

  it("rejects an id that couldn't be written into a photo's place", () => {
    expect(PhotoPointsSchema.safeParse({ ...emptyPhotoPoints(), points: [{ ...POINT, id: "north gate" }] }).success).toBe(
      false,
    );
  });
});
