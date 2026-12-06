import { describe, expect, it } from "vitest";
import { newAction, type Action, type MonitoringVisit } from "@/lib/schema/actions";
import type { Photo } from "@/lib/schema/photo";
import { newPhotoPoint, type PhotoPoint } from "@/lib/schema/photoPoints";
import type { PlanDate } from "@/lib/schema/planDate";
import { actionsWithReminderDone, buildReminders, pointsWithReminderDone, type Reminder } from "./reminderRules";

// Fall 2026.
const NOW = new Date(2026, 10, 10);
const fall26: PlanDate = { year: 2026, season: "fall" };
const winter27: PlanDate = { year: 2027, season: "winter" };

function reminders({ actions = [], points = [], photos = [], now = NOW }: { actions?: Action[]; points?: PhotoPoint[]; photos?: Photo[]; now?: Date }) {
  return buildReminders({ actions, photoPoints: points, photos, now });
}

const keys = (list: Reminder[]) => list.map((reminder) => reminder.key);

function visit(id: string, fields: Partial<MonitoringVisit> = {}): MonitoringVisit {
  return { id, date: { year: 2026, month: 10 }, notes: "", followUp: "Clear the gutter", remindEach: ["fall"], reminderDone: null, ...fields };
}

function withVisits(title: string, log: MonitoringVisit[], fields: Partial<Action> = {}): Action {
  return newAction(title, { id: title, monitoring: { photoNotes: "", notes: "", pointIds: [], log }, ...fields });
}

function photo(pointId: string, takenOn: PlanDate | null): Photo {
  return {
    schemaVersion: 1,
    id: "p1",
    file: "x.jpg",
    takenOn,
    caption: "",
    places: [`point:${pointId}`],
    addedAt: "2026-01-01T00:00:00.000Z",
  } as Photo;
}

describe("buildReminders: actions", () => {
  it("reminds of a start once its season arrives, not before", () => {
    const now = newAction("Oaks", { id: "a", startDate: fall26, remind: ["start"] });
    const later = newAction("Later", { id: "b", startDate: winter27, remind: ["start"] });
    expect(keys(reminders({ actions: [now, later] }))).toEqual(["action:a:start"]);
  });

  it("counts December as the coming winter", () => {
    const action = newAction("Prune", { id: "a", startDate: winter27, remind: ["start"] });
    expect(keys(reminders({ actions: [action], now: new Date(2026, 11, 1) }))).toEqual(["action:a:start"]);
  });

  it("keeps a one-off reminder up after its season has passed", () => {
    const action = newAction("Oaks", { id: "a", startDate: { year: 2026, season: "spring" }, remind: ["start"] });
    expect(keys(reminders({ actions: [action] }))).toEqual(["action:a:start"]);
  });

  it("reminds of a bare year from its first season", () => {
    const action = newAction("Culvert", { id: "a", targetEndDate: { year: 2027 }, remind: ["due"] });
    expect(reminders({ actions: [action] })).toEqual([]);
    expect(keys(reminders({ actions: [action], now: new Date(2027, 0, 5) }))).toEqual(["action:a:due"]);
  });

  it("drops the start reminder once the work has started, but keeps the due one", () => {
    const action = newAction("Fence", { id: "a", status: "in-progress", startDate: fall26, targetEndDate: fall26, remind: ["start", "due"] });
    expect(keys(reminders({ actions: [action] }))).toEqual(["action:a:due"]);
  });

  it("leaves out done and dropped work, unset reminders, and reminders without a date", () => {
    const actions = [
      newAction("Done", { status: "done", startDate: fall26, remind: ["start"] }),
      newAction("Dropped", { status: "dropped", targetEndDate: fall26, remind: ["due"] }),
      newAction("Unset", { startDate: fall26 }),
      newAction("Undated", { remind: ["start", "due"] }),
    ];
    expect(reminders({ actions })).toEqual([]);
  });
});

describe("buildReminders: photo points", () => {
  const point = (fields: Partial<PhotoPoint> = {}) => ({ ...newPhotoPoint("North gate"), id: "gate", retakeEach: ["fall" as const], ...fields });

  it("reminds in each chosen season", () => {
    expect(keys(reminders({ points: [point()] }))).toEqual(["retake:gate"]);
    expect(reminders({ points: [point({ retakeEach: ["spring"] })] })).toEqual([]);
  });

  it("stays quiet once marked done this season, and comes back next year", () => {
    const done = point({ reminderDone: { year: 2026, season: "fall" } });
    expect(reminders({ points: [done] })).toEqual([]);
    expect(keys(reminders({ points: [done], now: new Date(2027, 9, 1) }))).toEqual(["retake:gate"]);
  });

  it("counts a photo at the point dated this season as done", () => {
    expect(reminders({ points: [point()], photos: [photo("gate", { year: 2026, month: 10, day: 2 })] })).toEqual([]);
    expect(keys(reminders({ points: [point()], photos: [photo("gate", { year: 2025, month: 10 })] }))).toEqual(["retake:gate"]);
    expect(keys(reminders({ points: [point()], photos: [photo("other", { year: 2026, month: 10 })] }))).toEqual(["retake:gate"]);
  });
});

describe("buildReminders: upkeep", () => {
  it("reminds of the latest visit's follow-up in its seasons", () => {
    const roof = withVisits("roof", [visit("old", { date: { year: 2026, month: 5 } }), visit("new")], { status: "done" });
    expect(keys(reminders({ actions: [roof] }))).toEqual(["upkeep:roof:new"]);
  });

  it("ignores an older visit's reminder, an empty follow-up, and dropped work", () => {
    const older = withVisits("a", [visit("old", { date: { year: 2026, month: 5 } }), visit("new", { remindEach: [] })]);
    const empty = withVisits("b", [visit("v", { followUp: " " })]);
    const dropped = withVisits("c", [visit("v")], { status: "dropped" });
    expect(reminders({ actions: [older, empty, dropped] })).toEqual([]);
  });

  it("stays quiet once marked done this season", () => {
    const roof = withVisits("roof", [visit("v", { reminderDone: { year: 2026, season: "fall" } })]);
    expect(reminders({ actions: [roof] })).toEqual([]);
  });
});

describe("Done for this season", () => {
  it("turns off a one-off action reminder, keeping the other", () => {
    const action = newAction("Fence", { id: "a", startDate: fall26, targetEndDate: fall26, remind: ["start", "due"] });
    const [start] = reminders({ actions: [action] });
    expect(actionsWithReminderDone([action], start!, NOW)[0]!.remind).toEqual(["due"]);
  });

  it("marks upkeep done for this season", () => {
    const roof = withVisits("roof", [visit("v")]);
    const [upkeep] = reminders({ actions: [roof] });
    const [saved] = actionsWithReminderDone([roof], upkeep!, NOW);
    expect(saved!.monitoring.log[0]!.reminderDone).toEqual({ year: 2026, season: "fall" });
    expect(reminders({ actions: [saved!] })).toEqual([]);
  });

  it("marks a retake done for this season", () => {
    const point = { ...newPhotoPoint("Gate"), retakeEach: ["fall" as const] };
    const [retake] = reminders({ points: [point] });
    const [saved] = pointsWithReminderDone([point], retake!, NOW);
    expect(saved!.reminderDone).toEqual({ year: 2026, season: "fall" });
  });
});
