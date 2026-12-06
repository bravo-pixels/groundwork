import { describe, expect, it } from "vitest";
import { emptyValues, ValuesSchema } from "./values";

const UPDATED_AT = "2026-01-15T12:00:00.000Z";

describe("ValuesSchema", () => {
  it("accepts a partly answered worksheet with a write-in topic", () => {
    const result = ValuesSchema.safeParse({
      schemaVersion: 1,
      ratings: { "reducing-wildfire-risk": "very-important", "fishing-hunting": "undecided" },
      others: [{ label: "Raising bees", rating: "somewhat-important" }],
      updatedAt: UPDATED_AT,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a write-in topic that hasn't been rated yet", () => {
    const result = ValuesSchema.safeParse({
      schemaVersion: 1,
      ratings: {},
      others: [{ label: "Raising bees", rating: null }],
      updatedAt: UPDATED_AT,
    });
    expect(result.success).toBe(true);
  });

  it("rejects a rating outside the worksheet's four columns", () => {
    const result = ValuesSchema.safeParse({
      schemaVersion: 1,
      ratings: { "reducing-wildfire-risk": "extremely-important" },
      others: [],
      updatedAt: UPDATED_AT,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a write-in topic with no name", () => {
    const result = ValuesSchema.safeParse({
      schemaVersion: 1,
      ratings: {},
      others: [{ label: "", rating: "very-important" }],
      updatedAt: UPDATED_AT,
    });
    expect(result.success).toBe(false);
  });

  it("stores 'not answered' as a missing entry, never as a null rating", () => {
    const result = ValuesSchema.safeParse({
      schemaVersion: 1,
      ratings: { "reducing-wildfire-risk": null },
      others: [],
      updatedAt: UPDATED_AT,
    });
    expect(result.success).toBe(false);
  });

  it("has a valid empty state", () => {
    expect(ValuesSchema.safeParse(emptyValues()).success).toBe(true);
  });
});
