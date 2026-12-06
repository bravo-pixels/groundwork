import { describe, expect, it } from "vitest";
import { emptyVision, VisionSchema } from "./vision";

describe("VisionSchema", () => {
  it("accepts a well-formed vision", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 1,
      html: "<p>We steward this land for the next generation.</p>",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty html — a blank vision statement is a valid state, not an error", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 1,
      html: "",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a schemaVersion other than 1", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 2,
      html: "<p>hi</p>",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-string html field", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 1,
      html: null,
      updatedAt: "2026-01-15T12:00:00.000Z",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an updatedAt that isn't a valid ISO datetime", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 1,
      html: "<p>hi</p>",
      updatedAt: "not a date",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing field", () => {
    const result = VisionSchema.safeParse({
      schemaVersion: 1,
      html: "<p>hi</p>",
    });
    expect(result.success).toBe(false);
  });
});

describe("emptyVision", () => {
  it("produces a value that satisfies VisionSchema", () => {
    const result = VisionSchema.safeParse(emptyVision());
    expect(result.success).toBe(true);
  });

  it("starts with no content", () => {
    expect(emptyVision().html).toBe("");
  });
});
