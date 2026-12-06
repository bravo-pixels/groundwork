import { describe, expect, it } from "vitest";
import { ActionsSchema, newAction } from "../actions";
import { actualStart } from "./actualStart";

const at = "2026-11-05T12:00:00.000Z";
const old = (title: string, start: object | null, actual: object | null) => {
  const action = newAction(title, { id: title, createdAt: at, updatedAt: at, status: "done" });
  return { ...action, startDate: start, completion: { ...action.completion, startDate: actual } };
};

const OLD = {
  schemaVersion: 1,
  actions: [
    old("Roof", { year: 2026, season: "spring" }, { year: 2026, month: 4 }),
    old("Well", { year: 2026, month: 8 }, { month: 8, year: 2026 }),
    old("Fence", { year: 2026 }, null),
    old("Gutters", null, { year: 2025, month: 9 }),
  ],
  updatedAt: at,
};

const migrated = () => actualStart.apply(OLD) as { actions: { title: string; startDate: unknown; completion: Record<string, unknown> }[] };

describe("2026-12-actual-start", () => {
  it("is needed while any action's record has a start date key, even an empty one", () => {
    expect(actualStart.needed(OLD)).toBe(true);
    expect(actualStart.needed({ ...OLD, actions: [old("Fence", null, null)] })).toBe(true);
  });

  it("isn't needed for the new shape, or a file with no actions", () => {
    expect(actualStart.needed(actualStart.apply(OLD))).toBe(false);
    expect(actualStart.needed({ ...OLD, actions: [] })).toBe(false);
    expect(actualStart.needed(null)).toBe(false);
  });

  it("makes a differing actual start the start date, and drops the key everywhere", () => {
    expect(migrated().actions.map((a) => [a.title, a.startDate])).toEqual([
      ["Roof", { year: 2026, month: 4 }],
      ["Well", { year: 2026, month: 8 }],
      ["Fence", { year: 2026 }],
      ["Gutters", { year: 2025, month: 9 }],
    ]);
    expect(migrated().actions.some((a) => "startDate" in a.completion)).toBe(false);
    expect(ActionsSchema.safeParse(migrated()).success).toBe(true);
  });

  it("leaves the rest of the record alone", () => {
    expect(migrated().actions[0]!.completion).toEqual({ endDate: null, cost: null, notes: "" });
  });

  it("doesn't change the file it's given, and gives the same result run twice", () => {
    const before = structuredClone(OLD);
    const once = actualStart.apply(OLD);
    expect(OLD).toEqual(before);
    expect(actualStart.apply(once)).toEqual(once);
  });

  it("names each start date that changes, from what to what", () => {
    const change = actualStart.describe(OLD);
    expect(change.summary).toMatch(/These 2 start dates change/);
    expect(change.items).toEqual([
      "“Roof”: start date Spring 2026 becomes April 2026",
      "“Gutters”: no start date becomes September 2025",
    ]);
  });

  it("says no dates change when none differed", () => {
    const change = actualStart.describe({ ...OLD, actions: [OLD.actions[1], OLD.actions[2]] });
    expect(change.items).toEqual([]);
    expect(change.summary).toMatch(/no dates change/);
  });
});
