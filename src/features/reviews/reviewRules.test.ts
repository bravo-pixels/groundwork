import { describe, expect, it } from "vitest";
import { newAction, type MonitoringVisit } from "@/lib/schema/actions";
import { newNote } from "@/lib/schema/notes";
import type { Photo } from "@/lib/schema/photo";
import { newReview } from "@/lib/schema/reviews";
import {
  fiveYearUpdateDue,
  focusFor,
  openActions,
  planStartYear,
  reviewDue,
  reviewSummary,
  yearAtAGlance,
  yearToReview,
} from "./reviewRules";

const NOV_2026 = new Date(2026, 10, 6);
const JAN_2027 = new Date(2027, 0, 12);

describe("when the plan began", () => {
  it("is the cover's plan date, else the first review, else unknown", () => {
    expect(planStartYear({ year: 2024, season: "fall" }, [newReview(2022)])).toBe(2024);
    expect(planStartYear(null, [newReview(2025), newReview(2023)])).toBe(2023);
    expect(planStartYear(null, [])).toBeNull();
  });
});

describe("which year to review", () => {
  it("is the year just past, once the plan covered it and it isn't reviewed", () => {
    expect(yearToReview(JAN_2027, 2026, [])).toBe(2026);
    expect(reviewDue(JAN_2027, 2026, [])).toBe(2026);
  });

  it("is this year when last year is reviewed or the plan is newer", () => {
    expect(yearToReview(JAN_2027, 2026, [newReview(2026)])).toBe(2027);
    expect(yearToReview(NOV_2026, 2026, [])).toBe(2026);
    expect(yearToReview(NOV_2026, null, [])).toBe(2026);
    expect(yearToReview(NOV_2026, 2026, [newReview(2026)])).toBeNull();
  });

  it("isn't due before the plan has been through a whole year, or once reviewed", () => {
    expect(reviewDue(NOV_2026, 2026, [])).toBeNull();
    expect(reviewDue(NOV_2026, null, [])).toBeNull();
    expect(reviewDue(JAN_2027, 2026, [newReview(2026)])).toBeNull();
  });
});

describe("the five-year update", () => {
  it("is due five years after the plan began", () => {
    expect(fiveYearUpdateDue(2030, 2026, [])).toBe(false);
    expect(fiveYearUpdateDue(2031, 2026, [])).toBe(true);
  });

  it("counts again from the last earlier review that was a full update", () => {
    const full = newReview(2031, { fullUpdate: true });
    expect(fiveYearUpdateDue(2031, 2026, [full])).toBe(true);
    expect(fiveYearUpdateDue(2033, 2026, [full])).toBe(false);
    expect(fiveYearUpdateDue(2036, 2026, [full])).toBe(true);
  });
});

function visit(id: string, year: number, followUp = ""): MonitoringVisit {
  return { id, date: { year, month: 5 }, notes: "", followUp, remindEach: [], reminderDone: null };
}

describe("the year at a glance", () => {
  const roof = newAction("Roof", {
    status: "done",
    budget: 400,
    startDate: { year: 2026, month: 4 },
    completion: { endDate: { year: 2026, month: 5 }, cost: 340, notes: "" },
    monitoring: { photoNotes: "", notes: "", pointIds: [], log: [visit("v1", 2026, "Clear gutter"), visit("v2", 2027)] },
  });
  const well = newAction("Well test", {
    status: "done",
    completion: { endDate: { year: 2025 }, cost: 95, notes: "" },
  });
  const fence = newAction("Fence", { status: "in-progress", startDate: { year: 2026 } });
  // Planned to start that year but not begun: not "started".
  const oaks = newAction("Oaks", { startDate: { year: 2026 } });
  const photo = (id: string, year: number, places: string[]): Photo => ({
    schemaVersion: 1, id, file: `${id}.jpg`, takenOn: { year }, caption: "", places, tags: [], addedAt: "2026-11-06T00:00:00.000Z",
  });
  const photos = [photo("a", 2026, ["point:creek"]), photo("b", 2026, ["point:creek", "zone:z"]), photo("c", 2025, ["point:gate"])];

  it("gathers what was finished, started, visited and photographed in that year", () => {
    const glance = yearAtAGlance(2026, [roof, well, fence, oaks], photos);
    expect(glance.finished.map((a) => a.title)).toEqual(["Roof"]);
    expect([glance.spent, glance.budgeted]).toEqual([340, 400]);
    // With a finished project that had no budget, there's nothing fair to compare against.
    expect(yearAtAGlance(2026, [roof, { ...well, completion: { ...well.completion, endDate: { year: 2026 } } }], []).budgeted).toBeNull();
    expect(glance.started.map((a) => a.title)).toEqual(["Roof", "Fence"]);
    expect(glance.inProgress.map((a) => a.title)).toEqual(["Fence"]);
    expect(glance.visits.map((v) => v.visit.id)).toEqual(["v1"]);
    expect(glance.maintenance.map((v) => v.visit.followUp)).toEqual(["Clear gutter"]);
    expect([glance.photosTaken, glance.pointsVisited]).toEqual([2, 1]);
    const notes = [newNote({ id: "n1", date: { year: 2026, month: 3 } }), newNote({ id: "n2", date: { year: 2025 } }), newNote({ id: "n3", date: { year: 2026, month: 8 } })];
    expect(yearAtAGlance(2026, [], [], notes).notes.map((n) => n.id)).toEqual(["n3", "n1"]);
    expect(reviewSummary(newReview(2026), yearAtAGlance(2026, [], [], notes))).toBe("2 field notes");
    expect(reviewSummary(newReview(2026, { focusActionIds: ["x"] }), glance)).toBe("1 project finished · 1 visit · 1 in focus");
    expect(reviewSummary(newReview(2024), yearAtAGlance(2024, [], []))).toBe("Nothing recorded for the year");
  });

  it("offers only planned and in-progress actions to focus on", () => {
    expect(openActions([roof, well, fence, oaks]).map((a) => a.title)).toEqual(["Fence", "Oaks"]);
  });
});

describe("the focus for the year ahead", () => {
  it("comes from the latest review, while its year ahead isn't past", () => {
    const reviews = [newReview(2025, { focusActionIds: ["old"] }), newReview(2026, { focusActionIds: ["a1"] })];
    expect(focusFor(JAN_2027, reviews)).toEqual({ year: 2027, actionIds: new Set(["a1"]) });
    expect(focusFor(new Date(2028, 1, 1), reviews)).toBeNull();
    expect(focusFor(JAN_2027, [])).toBeNull();
  });
});
