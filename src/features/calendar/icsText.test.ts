import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "./calendarEvents";
import { calendarFileName, escapeText, foldLine, icsText } from "./icsText";

const NOW = new Date(Date.UTC(2026, 10, 12, 19, 0, 5));

const event: CalendarEvent = {
  uid: "action-oaks-start@prop-1.groundwork",
  kind: "start",
  day: "2026-12-01",
  summary: "Start: Release the big oaks",
  description: "From your Groundwork plan, Madrone Hollow.",
  yearly: false,
};

describe("escapeText", () => {
  it("escapes backslashes, semicolons, commas and line breaks", () => {
    expect(escapeText("a\\b; c, d\ne\r\nf")).toBe("a\\\\b\\; c\\, d\\ne\\nf");
  });
});

describe("foldLine", () => {
  const bytes = (text: string) => new TextEncoder().encode(text).length;

  it("leaves a short line alone", () => {
    expect(foldLine("SUMMARY:Short")).toBe("SUMMARY:Short");
  });

  it("folds at 75 bytes, continuing after a space", () => {
    const line = `DESCRIPTION:${"x".repeat(200)}`;
    const parts = foldLine(line).split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((part) => bytes(part) <= 75)).toBe(true);
    expect(parts.slice(1).every((part) => part.startsWith(" "))).toBe(true);
    expect(parts.map((part, i) => (i ? part.slice(1) : part)).join("")).toBe(line);
  });

  it("never splits a character across lines", () => {
    // 73 ASCII bytes, then two-byte letters: the fold falls between them.
    const line = `${"x".repeat(73)}ééé`;
    const parts = foldLine(line).split("\r\n");
    expect(parts[0]).toBe(`${"x".repeat(73)}é`);
    expect(bytes(parts[0]!)).toBe(75);
    expect(parts[1]).toBe(" éé");
  });
});

describe("icsText", () => {
  it("writes a 9 a.m. reminder with an alert, in floating local time", () => {
    const text = icsText([event], NOW);
    expect(text.split("\r\n")).toEqual([
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Groundwork//Groundwork//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Groundwork",
      "BEGIN:VEVENT",
      "UID:action-oaks-start@prop-1.groundwork",
      "DTSTAMP:20261112T190005Z",
      "DTSTART:20261201T090000",
      "DTEND:20261201T091500",
      "SUMMARY:Start: Release the big oaks",
      "DESCRIPTION:From your Groundwork plan\\, Madrone Hollow.",
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Start: Release the big oaks",
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]);
  });

  it("repeats yearly ones", () => {
    expect(icsText([{ ...event, yearly: true }], NOW)).toContain("DTEND:20261201T091500\r\nRRULE:FREQ=YEARLY\r\n");
  });

  it("uses CRLF throughout", () => {
    const text = icsText([{ ...event, description: "one\ntwo" }], NOW);
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("is a calendar with no events when there's nothing to add", () => {
    expect(icsText([], NOW)).toContain("X-WR-CALNAME:Groundwork\r\nEND:VCALENDAR\r\n");
  });
});

describe("calendarFileName", () => {
  it("names the file after the property, in plain words", () => {
    expect(calendarFileName("Madrone Hollow")).toBe("Groundwork calendar Madrone Hollow.ics");
    expect(calendarFileName("Oak/Hollow: west")).toBe("Groundwork calendar Oak Hollow west.ics");
    expect(calendarFileName("")).toBe("Groundwork calendar.ics");
  });
});
