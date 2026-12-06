import { describe, expect, it } from "vitest";
import { newAction } from "@/lib/schema/actions";
import { emptyAssessment } from "@/lib/schema/assessment";
import { GUIDELINE_IDS } from "@/lib/schema/assessmentGuideline";
import {
  actionForFollowUp,
  actionsForGoal,
  assessmentGoalSuggestions,
  droppedActions,
  goalForAssessmentGoal,
  listedActions,
  moveAction,
  projectRecord,
  promoteFollowUp,
  unpromotedFollowUps,
} from "./actionLinks";

function assessments() {
  const all = Object.fromEntries(GUIDELINE_IDS.map((id) => [id, emptyAssessment(id)])) as Record<
    (typeof GUIDELINE_IDS)[number],
    ReturnType<typeof emptyAssessment>
  >;
  all.riparian.summary.goals = [{ id: "r-g1", text: "A shaded creek" }];
  all.riparian.summary.followUps = [
    { id: "r-f1", text: "Fence the creek" },
    { id: "r-f2", text: "Plant willows" },
  ];
  all.wildlife.summary.followUps = [{ id: "w-f1", text: "Fence the creek from the pasture" }];
  return all;
}

describe("promoting follow-ups", () => {
  it("makes a new action at the end of the list, remembering its follow-up", () => {
    const first = newAction("Thin");
    const second = newAction("Gutters");
    const made = newAction("Fence the creek");
    const next = promoteFollowUp([first, second], { assessment: "riparian", followUpId: "r-f1" }, made);
    expect(next.map((a) => a.title)).toEqual(["Thin", "Gutters", "Fence the creek"]);
    expect(actionForFollowUp(next, "riparian", "r-f1")?.id).toBe(made.id);
  });

  it("adds a second follow-up to an existing action, so both show its status", () => {
    const fence = newAction("Fence the creek");
    let next = promoteFollowUp([], { assessment: "riparian", followUpId: "r-f1" }, fence);
    next = promoteFollowUp(next, { assessment: "wildlife", followUpId: "w-f1" }, next[0]!);
    expect(next).toHaveLength(1);
    expect(actionForFollowUp(next, "wildlife", "w-f1")?.id).toBe(fence.id);
    expect(actionForFollowUp(next, "riparian", "r-f1")?.id).toBe(fence.id);
    // The same follow-up id in another assessment is another follow-up.
    expect(actionForFollowUp(next, "water", "w-f1")).toBeUndefined();
  });

  it("lists only follow-ups no action was made from, by chosen guideline", () => {
    const fence = newAction("Fence", { sources: [{ assessment: "riparian", followUpId: "r-f1" }] });
    const groups = unpromotedFollowUps(["riparian", "wildlife"], assessments(), [fence]);
    expect(groups.map((g) => [g.id, g.followUps.map((f) => f.id)])).toEqual([
      ["riparian", ["r-f2"]],
      ["wildlife", ["w-f1"]],
    ]);
    expect(unpromotedFollowUps(["wildlife"], assessments(), [])).toHaveLength(1);
  });
});

describe("goals from assessments", () => {
  it("offers each chosen assessment's goals, keyed so a major goal remembers where it came from", () => {
    const rows = assessmentGoalSuggestions(["riparian"], assessments());
    expect(rows).toEqual([{ id: "assessment:riparian:r-g1", label: "A shaded creek", section: "Streams and riparian areas" }]);
    const goals = [{ id: "g", text: "Shade", from: [rows[0]!.id] }];
    expect(goalForAssessmentGoal(goals, "riparian", "r-g1")?.id).toBe("g");
    expect(goalForAssessmentGoal(goals, "wildlife", "r-g1")).toBeUndefined();
  });
});

describe("ordering", () => {
  it("moves an action past its neighbour in the numbered list, leaving done and dropped ones in place", () => {
    const [a, done, b, dropped, c] = [
      newAction("A"),
      newAction("Done", { status: "done" }),
      newAction("B", { status: "in-progress" }),
      newAction("Dropped", { status: "dropped" }),
      newAction("C"),
    ];
    const all = [a, done, b, dropped, c];
    expect(moveAction(all, b.id, -1).map((x) => x.title)).toEqual(["B", "Done", "A", "Dropped", "C"]);
    expect(moveAction(all, b.id, 1).map((x) => x.title)).toEqual(["A", "Done", "C", "Dropped", "B"]);
    expect(moveAction(all, a.id, -1)).toBe(all);
    expect(moveAction(all, c.id, 1)).toBe(all);
    expect(moveAction(all, done.id, -1)).toBe(all);
  });

  it("numbers only actions planned or in progress, and lists dropped ones apart", () => {
    const actions = [
      newAction("A"),
      newAction("B", { status: "done" }),
      newAction("C", { status: "in-progress" }),
      newAction("D", { status: "dropped" }),
    ];
    expect(listedActions(actions).map((x) => x.title)).toEqual(["A", "C"]);
    expect(droppedActions(actions).map((x) => x.title)).toEqual(["D"]);
  });
});

describe("the project record", () => {
  it("lists done actions, newest end date first, undated last in plan order", () => {
    const done = (title: string, endDate: { year: number; month?: number } | null) =>
      newAction(title, { status: "done", completion: { endDate, cost: null, notes: "" } });
    const actions = [
      done("Undated A", null),
      done("Spring 2025", { year: 2025, month: 4 }),
      newAction("Still planned"),
      newAction("Dropped", { status: "dropped" }),
      done("Fall 2026", { year: 2026, month: 10 }),
      done("Undated B", null),
    ];
    expect(projectRecord(actions).map((a) => a.title)).toEqual(["Fall 2026", "Spring 2025", "Undated A", "Undated B"]);
  });
});

describe("a goal's actions", () => {
  it("lists the actions serving it, in the user's order, and none for a goal nothing serves", () => {
    const fence = newAction("Fence the creek", { goalIds: ["g-creek"] });
    const oaks = newAction("Release the oaks", { goalIds: ["g-oaks", "g-creek"] });
    const lane = newAction("Clear the lane");
    expect(actionsForGoal([fence, oaks, lane], "g-creek")).toEqual([fence, oaks]);
    expect(actionsForGoal([fence, oaks, lane], "g-house")).toEqual([]);
  });
});
