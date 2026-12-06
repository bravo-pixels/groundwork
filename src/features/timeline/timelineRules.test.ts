import { describe, expect, it } from "vitest";
import { newAction, type Action } from "@/lib/schema/actions";
import type { PlanDate } from "@/lib/schema/planDate";
import { newReview } from "@/lib/schema/reviews";
import { buildTimeline, isEmpty, thisSeasonCount, type ActionRow } from "./timelineRules";

// Fall 2026: a Tuesday in November.
const NOW = new Date(2026, 10, 10);
const fall26: PlanDate = { year: 2026, season: "fall" };
const summer26: PlanDate = { year: 2026, season: "summer" };
const winter27: PlanDate = { year: 2027, season: "winter" };
const spring27: PlanDate = { year: 2027, season: "spring" };

function action(title: string, fields: Partial<Action> = {}): Action {
  return newAction(title, fields);
}

function timeline(actions: Action[], now = NOW, planDate: PlanDate | null = { year: 2026 }) {
  return buildTimeline({ actions, reviews: [], planDate, now });
}

const titles = (rows: { kind: string }[]) =>
  rows.map((row) => (row.kind === "action" ? (row as ActionRow).action.title : "review"));

describe("buildTimeline: where each action goes", () => {
  it("puts an action whose target end has passed under running late", () => {
    const t = timeline([action("Brush", { status: "in-progress", targetEndDate: summer26 })]);
    expect(titles(t.late)).toEqual(["Brush"]);
    expect(t.late[0]!.details).toContain("Was due Summer 2026");
  });

  it("puts work in progress in this season", () => {
    const t = timeline([action("Fence", { status: "in-progress", startDate: fall26, targetEndDate: spring27 })]);
    expect(t.groups[0]!.title).toBe("This season: Fall 2026");
    expect(titles(t.groups[0]!.rows)).toEqual(["Fence"]);
    const row = t.groups[0]!.rows[0] as ActionRow;
    expect(row.details).toEqual(["In progress"]);
  });

  it("puts planned work whose start has passed in this season, saying so", () => {
    const t = timeline([action("Oaks", { startDate: summer26, targetEndDate: spring27 })]);
    expect(t.groups[0]!.title).toBe("This season: Fall 2026");
    expect((t.groups[0]!.rows[0] as ActionRow).details).toContain("Was to start Summer 2026");
  });

  it("puts planned work starting this season in this season", () => {
    const t = timeline([action("Oaks", { startDate: fall26 })]);
    expect(t.groups[0]!.title).toBe("This season: Fall 2026");
    expect((t.groups[0]!.rows[0] as ActionRow).details).toEqual([]);
  });

  it("puts planned work in the season it starts", () => {
    const t = timeline([action("Oaks", { startDate: winter27, targetEndDate: { year: 2027, season: "fall" } })]);
    expect(t.groups.map((g) => g.title)).toEqual(["Winter 2026–27"]);
    const row = t.groups[0]!.rows[0] as ActionRow;
    expect(row.details).toEqual([]);
  });

  it("puts work with only a target end in the season it's due", () => {
    const t = timeline([action("Strip", { targetEndDate: { year: 2027, month: 6 } })]);
    expect(t.groups.map((g) => g.title)).toEqual(["Summer 2027"]);
  });

  it("lists work with no dates separately", () => {
    const t = timeline([action("Gutters")]);
    expect(t.noDates.map((a) => a.title)).toEqual(["Gutters"]);
    expect(t.groups).toEqual([]);
  });

  it("leaves out done and dropped work", () => {
    const t = timeline([
      action("Done", { status: "done", startDate: fall26 }),
      action("Dropped", { status: "dropped", startDate: fall26 }),
    ]);
    expect(isEmpty(t)).toBe(true);
  });

  it("orders seasons, and leaves out empty ones", () => {
    const t = timeline([
      action("Later", { startDate: { year: 2027, season: "summer" } }),
      action("Sooner", { startDate: winter27 }),
    ]);
    expect(t.groups.map((g) => g.title)).toEqual(["Winter 2026–27", "Summer 2027"]);
  });

  it("shows how many steps are done, and who's doing it", () => {
    const steps = [
      { id: "a", text: "One", done: true },
      { id: "b", text: "Two", done: false },
    ];
    const t = timeline([action("Fence", { status: "in-progress", steps, who: "Me, with Dale" })]);
    expect((t.groups[0]!.rows[0] as ActionRow).details).toEqual(["In progress", "1 of 2 steps", "Me, with Dale"]);
  });
});

describe("buildTimeline: dates that aren't seasons", () => {
  it("puts a month in its season", () => {
    const t = timeline([action("Strip", { startDate: { year: 2027, month: 4 } })]);
    expect(t.groups[0]!.title).toBe("Spring 2027");
  });

  it("puts December in the coming winter", () => {
    const t = timeline([action("Prune", { startDate: { year: 2026, month: 12 } })]);
    expect(t.groups[0]!.title).toBe("Winter 2026–27");
  });

  it("puts a bare year after that year's seasons", () => {
    const t = timeline([
      action("Culvert", { startDate: { year: 2028 } }),
      action("Fall job", { startDate: { year: 2028, season: "fall" } }),
      action("Next winter", { startDate: { year: 2029, month: 1 } }),
    ]);
    expect(t.groups.map((g) => g.title)).toEqual(["Fall 2028", "Sometime in 2028", "Winter 2028–29"]);
  });

  it("puts this year's bare year in this season", () => {
    const t = timeline([action("Sometime", { startDate: { year: 2026 } })]);
    expect(t.groups.map((g) => g.title)).toEqual(["This season: Fall 2026"]);
  });
});

describe("buildTimeline: when a date has passed", () => {
  it("isn't late until the season's last day is over", () => {
    const lastDay = timeline([action("Due fall", { targetEndDate: fall26 })], new Date(2026, 10, 30));
    expect(lastDay.late).toEqual([]);
    const nextDay = timeline([action("Due fall", { targetEndDate: fall26 })], new Date(2026, 11, 1));
    expect(titles(nextDay.late)).toEqual(["Due fall"]);
  });

  it("calls December 1 winter", () => {
    const t = timeline([action("Winter job", { startDate: winter27 })], new Date(2026, 11, 1));
    expect(t.groups[0]!.title).toBe("This season: Winter 2026–27");
  });

  it("isn't late for a bare year until the year is over", () => {
    expect(timeline([action("This year", { targetEndDate: { year: 2026 } })]).late).toEqual([]);
    expect(titles(timeline([action("This year", { targetEndDate: { year: 2026 } })], new Date(2027, 0, 1)).late)).toEqual(["This year"]);
  });
});

describe("buildTimeline: what's slipped", () => {
  it("says when late work was due", () => {
    const t = timeline([action("Brush", { status: "in-progress", startDate: { year: 2026, season: "spring" }, targetEndDate: summer26 })]);
    expect(t.late[0]!.details).toEqual(["In progress", "Was due Summer 2026"]);
  });
});

describe("buildTimeline: the annual review and upkeep", () => {
  it("adds the review of the year just past to this season", () => {
    const t = buildTimeline({ actions: [], reviews: [], planDate: { year: 2025 }, now: NOW });
    expect(t.groups[0]!.rows).toEqual([{ kind: "review", year: 2025, fullUpdate: false }]);
  });

  it("leaves the review out once it's done", () => {
    const t = buildTimeline({ actions: [], reviews: [newReview(2025)], planDate: { year: 2025 }, now: NOW });
    expect(t.groups).toEqual([]);
  });

  it("lists maintenance noted on the latest monitoring visit", () => {
    const visit = (id: string, date: PlanDate | null, followUp: string) => ({ id, date, notes: "", followUp, remindEach: [], reminderDone: null });
    const roof = action("Roof", {
      status: "done",
      monitoring: {
        photoNotes: "",
        notes: "",
        pointIds: [],
        log: [visit("old", { year: 2026, month: 5 }, "Old advice"), visit("new", { year: 2026, month: 10 }, "Clear the gutter each fall")],
      },
    });
    const quiet = action("Quiet", {
      monitoring: { photoNotes: "", notes: "", pointIds: [], log: [visit("v", { year: 2026, month: 10 }, "")] },
    });
    const t = timeline([roof, quiet]);
    expect(t.upkeep.map((u) => [u.action.title, u.visit.followUp])).toEqual([["Roof", "Clear the gutter each fall"]]);
  });
});

describe("thisSeasonCount", () => {
  it("counts this season's rows and what's running late", () => {
    const t = timeline([
      action("Brush", { status: "in-progress", targetEndDate: summer26 }),
      action("Fence", { status: "in-progress" }),
      action("Later", { startDate: winter27 }),
    ]);
    expect(thisSeasonCount(t)).toEqual({ now: 2, late: 1 });
  });

  it("is nothing when this season is empty", () => {
    expect(thisSeasonCount(timeline([action("Later", { startDate: winter27 })]))).toEqual({ now: 0, late: 0 });
  });
});
