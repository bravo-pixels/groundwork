import { describe, expect, it } from "vitest";
import { DescriptionSchema, emptyDescription } from "./description";

describe("DescriptionSchema", () => {
  it("accepts all four parts as HTML", () => {
    const result = DescriptionSchema.safeParse({
      schemaVersion: 1,
      history: "<p>Homesteaded in 1911.</p>",
      terrain: "<p>North-facing slopes above Butler Creek.</p>",
      currentUses: "<p>Our home, a woodlot and a small pasture.</p>",
      landscapeContext: "<p>Borders BLM land to the west.</p>",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("has a valid empty state — every part is optional", () => {
    expect(DescriptionSchema.safeParse(emptyDescription()).success).toBe(true);
  });

  it("rejects a missing part rather than guessing", () => {
    const withoutTerrain: Record<string, unknown> = { ...emptyDescription() };
    delete withoutTerrain.terrain;
    expect(DescriptionSchema.safeParse(withoutTerrain).success).toBe(false);
  });
});
