import { plainWords } from "@/lib/plainWords";
import type { CalendarEvent, Day } from "./calendarEvents";

/**
 * The calendar file (RFC 5545), written by hand: Groundwork needs only
 * reminders on a day, so no library (docs/calendar.md). Each event is a
 * 15-minute reminder at 9:00 a.m. in "floating" local time — 9 a.m. wherever
 * the landowner's calendar is — with an alert as it starts.
 */

const CRLF = "\r\n";

/** Text values escape backslashes, semicolons, commas and line breaks. */
export function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/** Lines longer than 75 bytes continue on the next line after a space, never splitting a character. */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    // The first line holds 75 bytes; each continuation 74, after its leading space.
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

const compact = (day: Day) => day.replace(/-/g, "");

function utcStamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function eventLines(event: CalendarEvent, stamp: string): string[] {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${compact(event.day)}T090000`,
    `DTEND:${compact(event.day)}T091500`,
  ];
  if (event.yearly) lines.push("RRULE:FREQ=YEARLY");
  lines.push(
    `SUMMARY:${escapeText(event.summary)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    // A reminder doesn't mark the landowner as busy.
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(event.summary)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
  );
  return lines;
}

/** The whole file, CRLF line endings throughout, ending with one. */
export function icsText(events: CalendarEvent[], now: Date): string {
  const stamp = utcStamp(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Groundwork//Groundwork//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Groundwork",
    ...events.flatMap((event) => eventLines(event, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** What the save dialog suggests: `Groundwork calendar Madrone Hollow.ics`. */
export function calendarFileName(propertyName: string): string {
  return `${["Groundwork calendar", plainWords(propertyName).slice(0, 60).trim()].filter(Boolean).join(" ")}.ics`;
}
