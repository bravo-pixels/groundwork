import { describe, expect, it } from "vitest";
import { newAction, type Action, type MonitoringVisit } from "@/lib/schema/actions";
import { newPhotoPoint, type PhotoPoint } from "@/lib/schema/photoPoints";
import type { PlanDate } from "@/lib/schema/planDate";
import { buildCalendarEvents, calendarSummary, dueDay, startDay, type CalendarEvent } from "./calendarEvents";

// November 12, 2026: Fall 2026.
const NOW = new Date(2026, 10, 12);

function events({
  actions = [],
  points = [],
  planDate = null,
  now = NOW,
  propertyId = "prop-1",
}: {
  actions?: Action[];
  points?: PhotoPoint[];
  planDate?: PlanDate | null;
  now?: Date;
  propertyId?: string;
}): CalendarEvent[] {
  return buildCalendarEvents({ propertyId, propertyName: "Madrone Hollow", actions, photoPoints: points, reviews: [], planDate, now });
}

const days = (list: CalendarEvent[]) => list.map((event) => `${event.kind} ${event.day}`);

describe("startDay and dueDay", () => {
  it("puts a season's start on its first day and its due date on its last month's first day", () => {
    expect(startDay({ year: 2026, season: "fall" })).toBe("2026-09-01");
    expect(dueDay({ year: 2026, season: "fall" })).toBe("2026-11-01");
    expect(startDay({ year: 2027, season: "spring" })).toBe("2027-03-01");
    expect(dueDay({ year: 2027, season: "summer" })).toBe("2027-08-01");
  });

  it("starts winter in the December before the year it's stored under", () => {
    // Winter 2026–27.
    expect(startDay({ year: 2027, season: "winter" })).toBe("2026-12-01");
    expect(dueDay({ year: 2027, season: "winter" })).toBe("2027-02-01");
  });

  it("uses a month's first day and a day as it is", () => {
    expect(startDay({ year: 2027, month: 6 })).toBe("2027-06-01");
    expect(dueDay({ year: 2027, month: 6 })).toBe("2027-06-01");
    expect(startDay({ year: 2026, month: 12, day: 15 })).toBe("2026-12-15");
    expect(dueDay({ year: 2026, month: 12, day: 15 })).toBe("2026-12-15");
  });

  it("runs a bare year from January 1, due December 1", () => {
    expect(startDay({ year: 2028 })).toBe("2028-01-01");
    expect(dueDay({ year: 2028 })).toBe("2028-12-01");
  });
});

describe("buildCalendarEvents: actions", () => {
  it("adds a planned action's start and due date, with the season in words", () => {
    const action = newAction("Release the big oaks", {
      id: "oaks",
      startDate: { year: 2027, season: "winter" },
      targetEndDate: { year: 2027, season: "fall" },
      who: "Me, with Dale",
    });
    const list = events({ actions: [action] });
    expect(days(list)).toEqual(["start 2026-12-01", "due 2027-11-01"]);
    expect(list[0]!.summary).toBe("Start: Release the big oaks");
    expect(list[0]!.description).toBe(
      "From your Groundwork plan, Madrone Hollow. Planned to start Winter 2026–27. Due by the end of Fall 2027. Who: Me, with Dale.",
    );
    expect(list[1]!.summary).toBe("Due: Release the big oaks");
    expect(list.every((event) => !event.yearly)).toBe(true);
  });

  it("drops the start once the action is in progress", () => {
    const action = newAction("Fence", {
      status: "in-progress",
      startDate: { year: 2027, season: "spring" },
      targetEndDate: { year: 2027, season: "summer" },
    });
    expect(days(events({ actions: [action] }))).toEqual(["due 2027-08-01"]);
  });

  it("leaves out done, dropped, undated and late actions", () => {
    const fall25: PlanDate = { year: 2025, season: "fall" };
    const actions = [
      newAction("Done", { status: "done", targetEndDate: { year: 2027 } }),
      newAction("Dropped", { status: "dropped", targetEndDate: { year: 2027 } }),
      newAction("Undated"),
      newAction("Late", { status: "in-progress", startDate: fall25, targetEndDate: { year: 2026, season: "summer" } }),
      newAction("Was to start", { startDate: fall25 }),
    ];
    expect(events({ actions })).toEqual([]);
  });

  it("moves a day already gone to tomorrow while its span isn't over", () => {
    // Fall 2026's due day, November 1, has gone; fall runs to November 30.
    const action = newAction("Strip", { status: "in-progress", targetEndDate: { year: 2026, season: "fall" } });
    expect(days(events({ actions: [action] }))).toEqual(["due 2026-11-13"]);
  });

  it("leaves out a date whose span ends today", () => {
    const action = newAction("Strip", { targetEndDate: { year: 2026, month: 11, day: 12 } });
    expect(events({ actions: [action] })).toEqual([]);
  });

  it("says a day-dated due date plainly", () => {
    const action = newAction("Burn", { targetEndDate: { year: 2026, month: 12, day: 15 }, steps: [
      { id: "s1", text: "Call", done: true },
      { id: "s2", text: "Pile", done: false },
    ] });
    expect(events({ actions: [action] })[0]!.description).toBe(
      "From your Groundwork plan, Madrone Hollow. Due December 15, 2026. 1 of 2 steps done.",
    );
  });
});

describe("buildCalendarEvents: repeating reminders", () => {
  it("adds a retake for each chosen season, next time its first day comes round", () => {
    const point = { ...newPhotoPoint("North gate"), id: "gate", retakeEach: ["fall", "spring"], marker: "Rebar by the gatepost" } as PhotoPoint;
    const list = events({ points: [point] });
    expect(days(list)).toEqual(["retake 2027-03-01", "retake 2027-09-01"]);
    expect(list.every((event) => event.yearly)).toBe(true);
    expect(list[0]!.summary).toBe("Retake the photo at North gate");
    expect(list[0]!.description).toBe("Each spring. From your Groundwork plan, Madrone Hollow. Marker: Rebar by the gatepost.");
  });

  it("starts a winter retake on December 1", () => {
    const point = { ...newPhotoPoint("Creek"), retakeEach: ["winter"] } as PhotoPoint;
    expect(days(events({ points: [point] }))).toEqual(["retake 2026-12-01"]);
  });

  it("adds upkeep from the latest visit only, with its follow-up as the note", () => {
    const visit = (id: string, month: number, followUp: string): MonitoringVisit => ({
      id,
      date: { year: 2026, month },
      notes: "",
      followUp,
      remindEach: ["fall"],
      reminderDone: null,
    });
    const action = newAction("Replace the pump house roof", {
      id: "roof",
      status: "done",
      monitoring: { photoNotes: "", notes: "", pointIds: [], log: [visit("v2", 10, "Clear fir needles"), visit("v1", 4, "Old")] },
    });
    const list = events({ actions: [action] });
    expect(days(list)).toEqual(["upkeep 2027-09-01"]);
    expect(list[0]!.summary).toBe("Upkeep: Replace the pump house roof");
    expect(list[0]!.description).toBe("Fall upkeep. From your Groundwork plan, Madrone Hollow.\nClear fir needles");
    expect(list[0]!.uid).toBe("upkeep-roof-v2-fall@prop-1.groundwork");
  });
});

describe("buildCalendarEvents: annual review", () => {
  it("falls on January 15 each year once the plan has a year behind it", () => {
    const [review] = events({ planDate: { year: 2025 } });
    expect(review).toMatchObject({ kind: "review", day: "2027-01-15", yearly: true });
  });

  it("waits for the January after the plan's first year", () => {
    expect(days(events({ planDate: { year: 2027, season: "spring" } }))).toEqual(["review 2028-01-15"]);
  });

  it("has none without a plan date or any reviews", () => {
    expect(events({})).toEqual([]);
  });
});

describe("buildCalendarEvents: identities", () => {
  const action = newAction("Oaks", { id: "oaks", startDate: { year: 2027, season: "spring" } });

  it("gives the same item the same UID every time", () => {
    const first = events({ actions: [action] }).map((event) => event.uid);
    const later = events({ actions: [action], now: new Date(2026, 11, 20) }).map((event) => event.uid);
    expect(first).toEqual(["action-oaks-start@prop-1.groundwork"]);
    expect(later).toEqual(first);
  });

  it("keeps two plans' events apart", () => {
    const other = events({ actions: [action], propertyId: "prop-2" });
    expect(other[0]!.uid).toBe("action-oaks-start@prop-2.groundwork");
  });

  it("keeps only safe characters in a UID", () => {
    const odd = newAction("Odd", { id: "a b/c", startDate: { year: 2027 } });
    expect(events({ actions: [odd], propertyId: "x@y" })[0]!.uid).toBe("action-a-b-c-start@x-y.groundwork");
  });
});

describe("calendarSummary", () => {
  it("counts what goes in", () => {
    const point = { ...newPhotoPoint("Gate"), retakeEach: ["fall"] } as PhotoPoint;
    const action = newAction("Oaks", { startDate: { year: 2027, season: "spring" }, targetEndDate: { year: 2027, season: "fall" } });
    expect(calendarSummary(events({ actions: [action], points: [point], planDate: { year: 2025 } }))).toEqual([
      "2 action dates",
      "1 repeating reminder",
      "the annual review",
    ]);
  });
});
