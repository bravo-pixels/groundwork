import { describe, expect, it } from "vitest";
import { addPlan, ensurePlan, isInsidePlan, planLabel, relocatePlan, removePlan, renamePlan, type PlanEntry } from "./planList";

const oak: PlanEntry = { path: "/plans/Oak Hollow", name: "Oak Hollow", restoredOn: null };
const back: PlanEntry = { path: "/plans/Back forty", name: "Back forty", restoredOn: null };

describe("addPlan", () => {
  it("adds to the end", () => {
    expect(addPlan([oak], back)).toEqual([oak, back]);
  });

  it("never lists a folder twice, and keeps its place", () => {
    const renamed = { ...oak, name: "Oak Ridge" };
    expect(addPlan([oak, back], renamed)).toEqual([renamed, back]);
  });
});

describe("ensurePlan", () => {
  it("adds an existing install's plan on first load, with its name still blank", () => {
    expect(ensurePlan([], "/plans/Oak Hollow")).toEqual([{ path: "/plans/Oak Hollow", name: "", restoredOn: null }]);
  });

  it("leaves a known plan as it is", () => {
    expect(ensurePlan([oak], oak.path)).toEqual([oak]);
  });
});

describe("removePlan", () => {
  it("takes only that plan off the list", () => {
    expect(removePlan([oak, back], oak.path)).toEqual([back]);
  });
});

describe("renamePlan", () => {
  it("refreshes the name and keeps the restored date", () => {
    const restored = { ...oak, restoredOn: "2026-11-10" };
    expect(renamePlan([restored], oak.path, "Oak Ridge")).toEqual([{ ...restored, name: "Oak Ridge" }]);
  });

  it("adds a plan that wasn't listed", () => {
    expect(renamePlan([], oak.path, "Oak Hollow")).toEqual([oak]);
  });
});

describe("relocatePlan", () => {
  it("points the plan at its new folder", () => {
    expect(relocatePlan([oak], oak.path, "/moved/Oak Hollow")).toEqual([{ ...oak, path: "/moved/Oak Hollow" }]);
  });
});

describe("planLabel", () => {
  it("is the plan's name", () => {
    expect(planLabel(oak)).toBe("Oak Hollow");
  });

  it("says when a plan was restored, so a copy can't pass for the original", () => {
    expect(planLabel({ ...oak, restoredOn: "2026-11-10" })).toBe("Oak Hollow, restored 2026-11-10");
  });

  it("falls back to the folder's name", () => {
    expect(planLabel({ ...oak, name: "" })).toBe("Oak Hollow");
    expect(planLabel({ path: "C:\\plans\\Back forty\\", name: "", restoredOn: null })).toBe("Back forty");
  });
});

describe("isInsidePlan", () => {
  it("matches the plan folder and anything under it", () => {
    expect(isInsidePlan("/plans/Oak Hollow", [oak])).toBe(true);
    expect(isInsidePlan("/plans/Oak Hollow/", [oak])).toBe(true);
    expect(isInsidePlan("/plans/Oak Hollow/photos", [oak])).toBe(true);
  });

  it("doesn't confuse a folder that only starts the same", () => {
    expect(isInsidePlan("/plans/Oak Hollow 2", [oak])).toBe(false);
  });

  it("allows the folder that holds the plans", () => {
    expect(isInsidePlan("/plans", [oak, back])).toBe(false);
  });

  it("handles Windows paths", () => {
    expect(isInsidePlan("C:\\plans\\Oak\\photos", [{ ...oak, path: "C:\\plans\\Oak" }])).toBe(true);
  });
});
