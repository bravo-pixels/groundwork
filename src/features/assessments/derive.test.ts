import { describe, expect, it } from "vitest";
import type { Answer } from "@/lib/schema/assessment";
import { guideline } from "@/lib/schema/guidelines";
import {
  bySection,
  concernsFrom,
  hasFrom,
  healthyFrom,
  notSureFrom,
  practicesToFollowUp,
  progress,
  systemSuggestions,
} from "./derive";
import { stepsOf } from "./steps";

const WILDLIFE = guideline("wildlife").content!;
const ECONOMICS = guideline("economics").content!;
const WATER = guideline("water").content!;
const a = (value: Answer["value"], extra: Partial<Answer> = {}): Answer => ({ value, note: "", ...extra });

describe("concernsFrom / healthyFrom", () => {
  const answers = {
    "invasive-problem-areas": a("yes"), // concern-if-yes → concern
    "water-disturbance": a("no"), // concern-if-yes → healthy
    "native-species-present": a("yes"), // good-if-yes → healthy
    "shaded-streams": a("no"), // good-if-yes → concern
    "habitat-oak": a("yes"), // describes → neither
    "cavity-trees": a("not-sure"), // neither
    "nesting-boxes": a("na"), // neither
    "agency-recommendations": a("no"), // Worksheet 2 — the review only looks at Worksheet 1
  };

  it("finds concerns either way an item can read", () => {
    expect(concernsFrom(WILDLIFE, answers).map((row) => row.id)).toEqual(["invasive-problem-areas", "shaded-streams"]);
  });

  it("finds healthy conditions either way an item can read", () => {
    expect(healthyFrom(WILDLIFE, answers).map((row) => row.id)).toEqual(["native-species-present", "water-disturbance"]);
  });

  it("names a write-in row by what the user wrote", () => {
    const rows = healthyFrom(WILDLIFE, { "food-other": a("yes", { writeIn: "Acorns" }) });
    expect(rows).toEqual([{ id: "food-other", label: "Other: Acorns", section: "Food sources" }]);
  });

  it("says “No” when the answer reads opposite to the item's wording", () => {
    const answers = { "shaded-streams": a("no"), "water-disturbance": a("no"), "invasive-problem-areas": a("yes") };
    expect(concernsFrom(WILDLIFE, answers).map((row) => row.label)).toEqual([
      "Problem areas of invasive/noxious/pest animal or plant species",
      "Streams with tree shade to keep water cooler: No",
    ]);
    expect(healthyFrom(WILDLIFE, answers).map((row) => row.label)).toEqual([
      "Excess disturbance or contamination of water sources (livestock access, erosion, stormwater or other contaminants entering water source): No",
    ]);
  });
});

describe("notSureFrom", () => {
  it("lists Worksheet 1 rows answered “Not sure”", () => {
    const rows = notSureFrom(WILDLIFE, { "cavity-trees": a("not-sure"), "habitat-oak": a("yes") });
    expect(rows).toEqual([{ id: "cavity-trees", label: "Wildlife trees with cavities", section: "Shelter or cover" }]);
  });
});

describe("practicesToFollowUp", () => {
  it("lists practices marked “Need to do” or “Consider”, in worksheet order", () => {
    const rows = practicesToFollowUp(WILDLIFE, {
      "leave-snags": a("consider"),
      "create-brush-piles": a("need-to-do"),
      "plant-native-food": a("ongoing"),
    });
    expect(rows.map((row) => [row.id, row.value])).toEqual([
      ["create-brush-piles", "need-to-do"],
      ["leave-snags", "consider"],
    ]);
  });
});

describe("progress", () => {
  it("counts answered rows, not notes", () => {
    const answers = { "habitat-oak": a("yes"), "habitat-meadows": a(null, { note: "Not sure what counts" }) };
    expect(progress(WILDLIFE, "resource", answers)).toEqual({ answered: 1, total: 33 });
    expect(progress(WILDLIFE, "management", answers)).toEqual({ answered: 0, total: 37 });
  });

  it("counts each written-answer box, one per part, ignoring blank ones", () => {
    const responses = { "time-energy-now": "Weekends", "business-plan": "  ", "physical-work": "Us and a neighbor" };
    expect(progress(ECONOMICS, "resource", { "own-boss": a("yes") }, responses)).toEqual({ answered: 3, total: 48 });
  });
});

describe("Economics’ worksheet answers", () => {
  it("reads natural-resource issues and upkeep as concerns, and values as neither", () => {
    const answers = {
      "issues-pasture": a("yes"),
      "maintenance-upgrades": a("yes"),
      "necessary-infrastructure": a("yes"),
      "own-boss": a("yes"),
    };
    expect(concernsFrom(ECONOMICS, answers).map((row) => row.id)).toEqual(["maintenance-upgrades", "issues-pasture"]);
    expect(healthyFrom(ECONOMICS, answers).map((row) => row.id)).toEqual(["necessary-infrastructure"]);
  });

  it("doesn't double a label's own colon when the answer is “No”", () => {
    const [row] = concernsFrom(ECONOMICS, { "necessary-infrastructure": a("no") });
    expect(row?.label).toBe("Do you have the necessary infrastructure for your enterprise? List any new infrastructure needs here: No");
  });
});

describe("systemSuggestions", () => {
  it("offers a system's own concerns, then its “Not sure” answers — and nothing from other systems", () => {
    const answers = {
      "well-quality": a("no"), // potable, good-if-yes → concern
      "spring-box": a("not-sure"), // potable
      "well-enough": a("yes"), // potable, healthy → not offered
      "pond-nuisance": a("yes"), // ponds → another system
    };
    const potable = systemSuggestions(WATER, answers, ["potable-well", "potable-spring"]);
    expect(potable.map((row) => [row.id, row.notSure ?? false])).toEqual([
      ["well-quality", false],
      ["spring-box", true],
    ]);
    expect(potable[0]?.label).toMatch(/: No$/);
    expect(systemSuggestions(WATER, answers, ["ponds"]).map((row) => row.id)).toEqual(["pond-nuisance"]);
  });
});

describe("bySection", () => {
  it("names each concern's section once, in worksheet order", () => {
    const answers = { "well-accessible": a("no"), "septic-accessible": a("no"), "pond-nuisance": a("yes") };
    expect(bySection(concernsFrom(WATER, answers))).toEqual([
      { section: "Potable water (assuming well water supply)", labels: ["Are facilities accessible?: No"] },
      { section: "Ponds", labels: ["Are nuisance conditions present (e.g. weeds, odor, mosquitoes)?"] },
      { section: "Septic systems", labels: ["Are facilities accessible?: No"] },
    ]);
  });
});

describe("stepsOf", () => {
  it("numbers worksheets only when a guideline has more than one", () => {
    expect(stepsOf(ECONOMICS).map((step) => step.label)).toEqual(["About", "Worksheet", "Summary for your plan"]);
    expect(stepsOf(WILDLIFE).map((step) => step.label)).toEqual([
      "About",
      "Worksheet 1",
      "Review",
      "Worksheet 2",
      "Summary for your plan",
    ]);
  });
});

describe("hasFrom", () => {
  it("tells whether a row has already been added to a list", () => {
    const list = [{ id: "1", text: "Brush piles", from: "create-brush-piles" }];
    expect(hasFrom(list, "create-brush-piles")).toBe(true);
    expect(hasFrom(list, "leave-snags")).toBe(false);
  });
});
