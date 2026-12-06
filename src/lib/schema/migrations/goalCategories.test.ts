import { describe, expect, it } from "vitest";
import { GoalsSchema } from "../goals";
import { goalCategories } from "./goalCategories";

const OLD = {
  schemaVersion: 1,
  goals: [
    { id: "g1", text: "Reduce fuels", categories: ["natural-resources"], from: ["assessment:wildfire:w1"] },
    { id: "g2", text: "Have fun!", categories: ["quality-of-life", "production-economic"], from: [] },
    { id: "g3", text: "Plant oaks", categories: [], from: [] },
  ],
  realityCheck: "<p>Time is short.</p>",
  updatedAt: "2026-11-05T12:00:00.000Z",
};

describe("2026-12-goal-categories", () => {
  it("is needed while any goal has a categories key, even an empty one", () => {
    expect(goalCategories.needed(OLD)).toBe(true);
    expect(goalCategories.needed({ ...OLD, goals: [{ id: "g", text: "t", categories: [], from: [] }] })).toBe(true);
  });

  it("isn't needed for the new shape, or a file with no goals", () => {
    expect(goalCategories.needed(goalCategories.apply(OLD))).toBe(false);
    expect(goalCategories.needed({ ...OLD, goals: [] })).toBe(false);
    expect(goalCategories.needed(null)).toBe(false);
  });

  it("takes categories off every goal and leaves everything else as it was", () => {
    const migrated = goalCategories.apply(OLD);
    expect(migrated).toEqual({
      ...OLD,
      goals: [
        { id: "g1", text: "Reduce fuels", from: ["assessment:wildfire:w1"] },
        { id: "g2", text: "Have fun!", from: [] },
        { id: "g3", text: "Plant oaks", from: [] },
      ],
    });
    expect(GoalsSchema.safeParse(migrated).success).toBe(true);
  });

  it("doesn't change the file it's given", () => {
    const before = structuredClone(OLD);
    goalCategories.apply(OLD);
    expect(OLD).toEqual(before);
  });

  it("gives the same result run twice", () => {
    const once = goalCategories.apply(OLD);
    expect(goalCategories.apply(once)).toEqual(once);
  });

  it("names each goal that loses a category, with what it had", () => {
    const change = goalCategories.describe(OLD);
    expect(change.summary).toMatch(/removed from these 2 goals/);
    expect(change.items).toEqual([
      "“Reduce fuels” (natural resources)",
      "“Have fun!” (quality of life, production/economic)",
    ]);
  });

  it("says nothing is lost when no goal had a category", () => {
    const change = goalCategories.describe({ ...OLD, goals: [OLD.goals[2]] });
    expect(change.items).toEqual([]);
    expect(change.summary).toMatch(/nothing you wrote is removed/);
  });
});
