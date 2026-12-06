import { describe, expect, it } from "vitest";
import { ActionSchema, emptyMonitoring, newAction, type MonitoringVisit } from "@/lib/schema/actions";
import type { Photo } from "@/lib/schema/photo";
import { newPhotoPoint } from "@/lib/schema/photoPoints";
import {
  actionPhotos,
  actionsToMonitor,
  beforeAndAfter,
  isMonitored,
  lastMonitored,
  today,
  visitsNewestFirst,
  visitsOldestFirst,
} from "./monitoring";

function photo(id: string, year: number, places: string[] = ["action:a1"]): Photo {
  return { schemaVersion: 1, id, file: `${id}.jpg`, takenOn: { year }, caption: "", places, tags: [], addedAt: "2026-11-05T00:00:00.000Z" };
}

function visit(id: string, date: MonitoringVisit["date"]): MonitoringVisit {
  return { id, date, notes: "", followUp: "", remindEach: [], reminderDone: null };
}

describe("an action's photos", () => {
  it("are the photos placed on it, oldest first", () => {
    const photos = [photo("late", 2027), photo("other", 2020, ["point:x"]), photo("early", 2025)];
    expect(actionPhotos(photos, "a1").map((p) => p.id)).toEqual(["early", "late"]);
  });
});

describe("the before and after pair", () => {
  const a = photo("a", 2024, ["point:gate"]);
  const b = photo("b", 2025, ["point:gate"]);
  const c = photo("c", 2026, ["point:gate"]);
  const gate = { ...newPhotoPoint("Gate"), id: "gate" };
  const creek = { ...newPhotoPoint("Creek"), id: "creek" };
  const watching = (...pointIds: string[]) => ({ monitoring: { ...emptyMonitoring(), pointIds } });

  it("is nothing when the action isn't watched from a photo point", () => {
    expect(beforeAndAfter(watching(), [gate], [a, b, c])).toEqual({ point: null, before: null, after: null });
  });

  it("is the first point's earliest and latest until a pair is chosen there", () => {
    const pair = beforeAndAfter(watching("gate", "creek"), [creek, gate], [c, a, b]);
    expect([pair.point?.id, pair.before?.id, pair.after?.id]).toEqual(["gate", "a", "c"]);
  });

  it("is the pair chosen on the point's page", () => {
    const pair = beforeAndAfter(watching("gate"), [{ ...gate, compare: { from: "b", to: "c" } }], [a, b, c]);
    expect([pair.before?.id, pair.after?.id]).toEqual(["b", "c"]);
  });

  it("skips a point that was removed", () => {
    expect(beforeAndAfter(watching("gone", "creek"), [creek, gate], [a]).point?.id).toBe("creek");
  });

  it("makes a point's only photo the before", () => {
    expect(beforeAndAfter(watching("gate"), [gate], [a])).toEqual({ point: gate, before: a, after: null });
  });
});

describe("the monitoring log", () => {
  const log = [
    visit("spring", { year: 2027, season: "spring" }),
    visit("undated", null),
    visit("fall", { year: 2026, season: "fall" }),
    visit("may", { year: 2027, month: 5, day: 2 }),
  ];

  it("reads newest first on screen and oldest first on paper, undated last", () => {
    expect(visitsNewestFirst(log).map((v) => v.id)).toEqual(["may", "spring", "fall", "undated"]);
    expect(visitsOldestFirst(log).map((v) => v.id)).toEqual(["fall", "spring", "may", "undated"]);
  });

  it("gives the last date monitored", () => {
    const action = newAction("Plant buffer");
    expect(lastMonitored(action)).toBeNull();
    expect(isMonitored(action)).toBe(false);
    const monitored = { ...action, monitoring: { ...action.monitoring, log } };
    expect(lastMonitored(monitored)).toEqual({ year: 2027, month: 5, day: 2 });
    expect(isMonitored(monitored)).toBe(true);
  });
});

describe("which actions print monitoring sheets", () => {
  it("are those in progress, done, or with any monitoring", () => {
    const planned = newAction("Planned");
    const started = newAction("Started", { status: "in-progress" });
    const done = newAction("Done", { status: "done" });
    const dropped = newAction("Dropped", { status: "dropped" });
    const withNotes = newAction("Noted", { monitoring: { photoNotes: "From the gate", notes: "", pointIds: [], log: [] } });
    const withPhoto = newAction("Photographed");
    const photos = [photo("p", 2026, [`action:${withPhoto.id}`])];
    const chosen = actionsToMonitor([planned, started, done, dropped, withNotes, withPhoto], photos);
    expect(chosen.map((a) => a.title)).toEqual(["Started", "Done", "Noted", "Photographed"]);
  });
});

describe("today", () => {
  it("is a plan date to the day", () => {
    expect(today(new Date(2026, 10, 5))).toEqual({ year: 2026, month: 11, day: 5 });
  });
});

describe("actions saved before monitoring", () => {
  it("load with monitoring empty", () => {
    const old: Record<string, unknown> = { ...newAction("Saved by v0.3.1") };
    delete old.monitoring;
    expect(ActionSchema.parse(old).monitoring).toEqual(emptyMonitoring());
  });
});
