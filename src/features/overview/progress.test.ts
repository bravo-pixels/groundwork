import { describe, expect, it } from "vitest";
import { ActionsSchema, emptyActions } from "@/lib/schema/actions";
import { AssessmentSchema, emptyAssessment } from "@/lib/schema/assessment";
import { GUIDELINE_IDS, type GuidelineId } from "@/lib/schema/assessmentGuideline";
import { DescriptionSchema, emptyDescription } from "@/lib/schema/description";
import { emptyGoals, GoalsSchema } from "@/lib/schema/goals";
import { emptyMaps, MapsSchema } from "@/lib/schema/maps";
import { PropertySchema } from "@/lib/schema/property";
import { emptyValues, ValuesSchema } from "@/lib/schema/values";
import { emptyVision, VisionSchema } from "@/lib/schema/vision";
import { emptyZones, ZonesSchema } from "@/lib/schema/zones";
import { emptyReviews, newReview, ReviewsSchema } from "@/lib/schema/reviews";
import { planProgress, reviewsProgress, type Plan } from "./progress";
import { excerpt, hasText, htmlText } from "./text";

const SAMPLE = import.meta.glob("../../../e2e/fixtures/sample-plan/properties/sample-property/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
const sample = (path: string) =>
  JSON.parse(SAMPLE[`../../../e2e/fixtures/sample-plan/properties/sample-property/${path}`]!) as unknown;

function samplePlan(): Plan {
  const assessments = {} as Record<GuidelineId, ReturnType<typeof emptyAssessment>>;
  for (const id of GUIDELINE_IDS) {
    const raw = SAMPLE[`../../../e2e/fixtures/sample-plan/properties/sample-property/assessments/${id}.json`];
    assessments[id] = raw ? AssessmentSchema.parse(JSON.parse(raw)) : emptyAssessment(id);
  }
  return {
    property: PropertySchema.parse(sample("property.json")),
    description: DescriptionSchema.parse(sample("description.json")),
    values: ValuesSchema.parse(sample("values.json")),
    vision: VisionSchema.parse(sample("vision.json")),
    maps: MapsSchema.parse(sample("maps.json")),
    zones: ZonesSchema.parse(sample("zones.json")),
    assessments,
    goals: GoalsSchema.parse(sample("goals.json")),
    actions: ActionsSchema.parse(sample("actions.json")),
    reviews: ReviewsSchema.parse(sample("reviews.json")),
  };
}

/** A plan straight after onboarding: just a name. */
function newPlan(): Plan {
  const assessments = Object.fromEntries(GUIDELINE_IDS.map((id) => [id, emptyAssessment(id)])) as Plan["assessments"];
  return {
    property: PropertySchema.parse({
      schemaVersion: 1,
      id: "p",
      name: "Oak Hollow",
      address: "",
      county: "",
      acreage: null,
      zoning: "",
      specialAssessments: "",
      notes: "",
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-10-01T00:00:00.000Z",
    }),
    description: emptyDescription(),
    values: emptyValues(),
    vision: emptyVision(),
    maps: emptyMaps(),
    zones: emptyZones(),
    assessments,
    goals: emptyGoals(),
    actions: emptyActions(),
    reviews: emptyReviews(),
  };
}

const NOV_2026 = new Date(2026, 10, 6);
const statuses = (plan: Plan) => planProgress(plan, NOV_2026).sections.map((s) => [s.label, s.status, s.detail]);

describe("planProgress", () => {
  it("a new plan: Property started, everything else not started, nowhere to continue but Property", () => {
    expect(statuses(newPlan())).toEqual([
      ["Property", "started", "add owner name, county and acreage"],
      ["Map and zones", "not-started", "no maps or zones yet"],
      ["Property description", "not-started", "0 of 4 parts"],
      ["Stewardship values", "not-started", "0 of 17 rated"],
      ["Vision", "not-started", "not written yet"],
      ["Resource assessments", "not-started", "none chosen yet"],
      ["Goals", "not-started", "no goals yet"],
      ["Priority actions", "not-started", "no actions yet"],
      ["Annual review", "not-started", "no reviews yet"],
    ]);
    // Empty defaults carry a fresh updatedAt, but only started sections count.
    expect(planProgress(newPlan()).continueTo?.to).toBe("/property");
  });

  it("the sample plan: every section done or nearly", () => {
    expect(statuses(samplePlan())).toEqual([
      ["Property", "done", "done"],
      ["Map and zones", "done", "1 map, 5 zones"],
      ["Property description", "done", "4 of 4 parts"],
      ["Stewardship values", "done", "17 of 17 rated"],
      ["Vision", "done", "written"],
      ["Resource assessments", "started", "7 of 8 done"],
      ["Goals", "done", "5 goals · reality check written"],
      // The barn gutters are on the list with no plan yet, as the timeline's "No dates yet" shows.
      ["Priority actions", "started", "8 priority actions · 2 done · 1 monitored"],
      ["Annual review", "done", "Last reviewed November 2, 2026"],
    ]);
  });

  it("counts an assessment done only when every item is answered and the summary has something", () => {
    const { assessments } = planProgress(samplePlan());
    expect(assessments.map((a) => [a.label, a.status, a.detail])).toEqual([
      ["Forests and woodlands", "done", "done"],
      ["Wildfire preparedness", "done", "done"],
      ["Wildlife habitat", "done", "done"],
      ["Streams and riparian areas", "done", "done"],
      ["Pastures", "done", "done"],
      ["Soil", "done", "done"],
      ["Water systems", "done", "done"],
      // The sample leaves a few Economics rows and one written answer blank.
      ["Economics and enterprise", "started", "worksheet 42 of 48 · summary done"],
    ]);
  });

  it("an assessment chosen but untouched is not started; a note alone starts it", () => {
    const plan = newPlan();
    plan.property.assessments = ["soils"];
    expect(planProgress(plan).assessments[0]).toMatchObject({ status: "not-started", detail: "not started" });
    plan.assessments.soils.answers["bare-soil"] = { value: null, note: "North paddock" };
    expect(planProgress(plan).assessments[0]).toMatchObject({
      status: "started",
      detail: "worksheets 0 of 40 · summary not started",
    });
    expect(planProgress(plan).sections[5]).toMatchObject({ status: "started", detail: "0 of 1 done" });
  });

  it("lists each chosen guideline, Wildfire included", () => {
    const plan = newPlan();
    plan.property.assessments = ["wildfire", "wildlife"];
    expect(planProgress(plan).assessments.map((a) => a.to)).toEqual(["/assessments/wildfire", "/assessments/wildlife"]);
  });

  it("continues to the started section saved most recently", () => {
    const plan = samplePlan();
    plan.vision = { ...plan.vision, updatedAt: "2026-10-05T00:00:00.000Z" };
    plan.assessments.pastures = { ...plan.assessments.pastures, updatedAt: "2026-10-06T00:00:00.000Z" };
    plan.reviews = { ...plan.reviews, updatedAt: "2026-10-01T00:00:00.000Z" };
    expect(planProgress(plan).continueTo).toMatchObject({ to: "/assessments/pastures", label: "Pastures" });
  });
});

describe("goals and priority actions", () => {
  it("counts goals done with three or more and a reality check", () => {
    const plan = newPlan();
    plan.goals.goals = [{ id: "g1", text: "Have fun!", from: [] }];
    expect(planProgress(plan).sections[6]).toMatchObject({ status: "started", detail: "1 goal · reality check not written yet" });
    plan.goals.goals.push({ id: "g2", text: "B", from: [] }, { id: "g3", text: "C", from: [] });
    plan.goals.realityCheck = "<p>Weekends only.</p>";
    expect(planProgress(plan).sections[6]).toMatchObject({ status: "done", detail: "3 goals · reality check written" });
  });

  it("counts priority actions done once each has a description and both dates", () => {
    const plan = newPlan();
    const action = { ...samplePlan().actions.actions[0]!, description: "" };
    plan.actions.actions = [action];
    expect(planProgress(plan).sections[7]).toMatchObject({ status: "started", detail: "1 priority action" });
    plan.actions.actions = [{ ...action, description: "<p>Fence it.</p>" }];
    expect(planProgress(plan).sections[7]?.status).toBe("done");
  });

  it("judges only the numbered list: done and dropped actions don't need dates", () => {
    const plan = newPlan();
    const action = samplePlan().actions.actions[0]!;
    const bare = { ...action, description: "", startDate: null, targetEndDate: null };
    plan.actions.actions = [action, { ...bare, id: "d", status: "done" }, { ...bare, id: "x", status: "dropped" }];
    expect(planProgress(plan).sections[7]).toMatchObject({ status: "done", detail: "3 priority actions · 1 done" });
    plan.actions.actions = [{ ...bare, id: "d", status: "done" }];
    expect(planProgress(plan).sections[7]?.status).toBe("done");
    plan.actions.actions = [{ ...bare, id: "x", status: "dropped" }];
    expect(planProgress(plan).sections[7]?.status).toBe("started");
  });
});

describe("text helpers", () => {
  it("strips tags and entities", () => {
    expect(htmlText("<p>Oak &amp; madrone</p><ul><li>Creek</li></ul>")).toBe("Oak & madrone Creek");
  });

  it("doesn't count an empty paragraph as written", () => {
    expect(hasText("<p></p>")).toBe(false);
    expect(hasText("<p> </p>")).toBe(false);
    expect(hasText("<p>x</p>")).toBe(true);
  });

  it("cuts an excerpt at a word", () => {
    expect(excerpt("one two three four", 9)).toBe("one two…");
    expect(excerpt("short", 9)).toBe("short");
  });
});

describe("the annual review's status", () => {
  const property = (planDate: { year: number } | null) => ({ ...newPlan().property, cover: { ...newPlan().property.cover, planDate } });
  const reviews = (...list: ReturnType<typeof newReview>[]) => ({ ...emptyReviews(), reviews: list });
  const JAN_2028 = new Date(2028, 0, 10);

  it("says when the first review is due, without counting as behind", () => {
    expect(reviewsProgress(reviews(), property({ year: 2027 }), JAN_2028)).toMatchObject({
      status: "not-started",
      detail: "2027 not reviewed yet",
    });
    expect(reviewsProgress(reviews(), property({ year: 2028 }), JAN_2028)).toMatchObject({
      status: "not-started",
      detail: "first review due 2029",
    });
  });

  it("is started by a review, and done once last year's or this year's looks back", () => {
    const empty = newReview(2027);
    expect(reviewsProgress(reviews(empty), property({ year: 2026 }), JAN_2028)).toMatchObject({
      status: "started",
      detail: "2027 review started",
    });
    const written = newReview(2027, { lookingBack: "<p>Dry summer.</p>", reviewedOn: { year: 2028, month: 1 } });
    expect(reviewsProgress(reviews(written), property({ year: 2026 }), JAN_2028)).toMatchObject({
      status: "done",
      detail: "Last reviewed January 2028",
    });
    const old = newReview(2025, { lookingBack: "<p>Old.</p>" });
    expect(reviewsProgress(reviews(old), property({ year: 2024 }), JAN_2028)).toMatchObject({
      status: "started",
      detail: "2027 not reviewed yet",
    });
  });
});
