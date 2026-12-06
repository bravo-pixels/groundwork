import { describe, expect, it } from "vitest";
import { GroundworkIndexSchema } from "./groundworkIndex";

describe("GroundworkIndexSchema", () => {
  it("accepts an index with one property", () => {
    const result = GroundworkIndexSchema.safeParse({
      schemaVersion: 1,
      properties: [{ id: "a1b2", name: "My Property" }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts an empty properties list", () => {
    const result = GroundworkIndexSchema.safeParse({ schemaVersion: 1, properties: [] });
    expect(result.success).toBe(true);
  });

  it("rejects a property entry missing a name", () => {
    const result = GroundworkIndexSchema.safeParse({
      schemaVersion: 1,
      properties: [{ id: "a1b2" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a schemaVersion other than 1", () => {
    const result = GroundworkIndexSchema.safeParse({ schemaVersion: 2, properties: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a non-array properties field", () => {
    const result = GroundworkIndexSchema.safeParse({ schemaVersion: 1, properties: {} });
    expect(result.success).toBe(false);
  });
});
