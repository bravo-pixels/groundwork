import { describe, expect, it } from "vitest";
import { ActionsSchema, newAction } from "../actions";
import { actionPriority } from "./actionPriority";

const at = "2026-11-05T12:00:00.000Z";
const old = (title: string, priority: boolean, status = "planned") => ({
  ...newAction(title, { status: status as "planned", createdAt: at, updatedAt: at, id: title }),
  priority,
});

const OLD = {
  schemaVersion: 1,
  actions: [old("Gutters", false), old("Thin", true), old("Roof", false, "done"), old("Fence", true, "in-progress")],
  updatedAt: at,
};

describe("2026-12-action-priority", () => {
  it("is needed while any action has a priority key", () => {
    expect(actionPriority.needed(OLD)).toBe(true);
    expect(actionPriority.needed({ ...OLD, actions: [old("Thin", true)] })).toBe(true);
  });

  it("isn't needed for the new shape, or a file with no actions", () => {
    expect(actionPriority.needed(actionPriority.apply(OLD))).toBe(false);
    expect(actionPriority.needed({ ...OLD, actions: [] })).toBe(false);
    expect(actionPriority.needed(null)).toBe(false);
  });

  it("puts other projects after the priority actions, each in its order, and drops the key", () => {
    const migrated = actionPriority.apply(OLD) as { actions: Record<string, unknown>[] };
    expect(migrated.actions.map((a) => a.title)).toEqual(["Thin", "Fence", "Gutters", "Roof"]);
    expect(migrated.actions.some((a) => "priority" in a)).toBe(false);
    expect(ActionsSchema.safeParse(migrated).success).toBe(true);
  });

  it("changes nothing else about an action", () => {
    const migrated = actionPriority.apply(OLD) as { actions: Record<string, unknown>[] };
    const gutters: Record<string, unknown> = { ...OLD.actions[0]! };
    delete gutters.priority;
    expect(migrated.actions[2]).toEqual(gutters);
  });

  it("doesn't change the file it's given, and gives the same result run twice", () => {
    const before = structuredClone(OLD);
    const once = actionPriority.apply(OLD);
    expect(OLD).toEqual(before);
    expect(actionPriority.apply(once)).toEqual(once);
  });

  it("names each other project that joins the list, with its status", () => {
    const change = actionPriority.describe(OLD);
    expect(change.summary).toMatch(/These 2 join the end of your priority actions/);
    expect(change.items).toEqual(["“Gutters” (planned)", "“Roof” (done)"]);
  });

  it("says nothing moves when there were no other projects", () => {
    const change = actionPriority.describe({ ...OLD, actions: [old("Thin", true)] });
    expect(change.items).toEqual([]);
    expect(change.summary).toMatch(/nothing moves/);
  });
});
