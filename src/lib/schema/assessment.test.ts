import { describe, expect, it } from "vitest";
import { AssessmentSchema, emptyAssessment } from "./assessment";

describe("AssessmentSchema", () => {
  it("has a valid empty state for every guideline", () => {
    expect(AssessmentSchema.safeParse(emptyAssessment("wildlife")).success).toBe(true);
    expect(AssessmentSchema.safeParse(emptyAssessment("soils")).success).toBe(true);
    expect(AssessmentSchema.safeParse(emptyAssessment("economics")).success).toBe(true);
  });

  it("accepts answers from either scale, notes, and a write-in", () => {
    const result = AssessmentSchema.safeParse({
      ...emptyAssessment("wildlife"),
      assessedOn: { year: 2026, season: "fall" },
      answers: {
        "habitat-other": { value: "yes", note: "", writeIn: "Rock outcrops" },
        "create-brush-piles": { value: "need-to-do", note: "Two by the woodland edge" },
        "cavity-trees": { value: null, note: "Need to look in the north woodlot" },
      },
      review: {
        concerns: [{ id: "1", text: "Scotch broom on the north fence", from: "invasive-problem-areas" }],
        overallCondition: "fair",
        investigate: [],
      },
    });
    expect(result.success).toBe(true);
  });

  it("loads a review saved before systems existed, with no systems rated", () => {
    const older: Partial<ReturnType<typeof emptyAssessment>["review"]> = emptyAssessment("wildlife").review;
    delete older.systems;
    const result = AssessmentSchema.safeParse({ ...emptyAssessment("wildlife"), review: older });
    expect(result.success && result.data.review.systems).toEqual({});
  });

  it("accepts each system's rating and actions", () => {
    const result = AssessmentSchema.safeParse({
      ...emptyAssessment("water"),
      review: {
        ...emptyAssessment("water").review,
        systems: {
          potable: { condition: "fair", actions: [{ id: "1", text: "Test the well for nitrates", from: "well-quality" }] },
          wastewater: { condition: null, actions: [{ id: "2", text: "Have the septic tank pumped" }] },
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects an answer no scale offers", () => {
    const result = AssessmentSchema.safeParse({
      ...emptyAssessment("wildlife"),
      answers: { "habitat-oak": { value: "maybe", note: "" } },
    });
    expect(result.success).toBe(false);
  });

  it("rejects a blank line in a list", () => {
    const result = AssessmentSchema.safeParse({
      ...emptyAssessment("wildlife"),
      summary: { goals: [{ id: "1", text: "" }], findings: "", followUps: [] },
    });
    expect(result.success).toBe(false);
  });
});
