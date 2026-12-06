import { z } from "zod";

/**
 * A date as people write them in a land plan: a year, optionally narrowed to
 * a season, a month, or a day — "2026", "Fall 2026", "October 2026",
 * "October 15, 2026" (see docs/plan-template-mapping.md, "Dates"). Used for
 * the cover date, assessment dates, action and monitoring dates, and photo
 * dates (an old print may be dated only "1952").
 */

export const SEASONS = ["winter", "spring", "summer", "fall"] as const;
export type Season = (typeof SEASONS)[number];

/** The month each season starts in, for sorting — a stored Winter 2026 (shown "Winter 2025–26") sorts at early 2026. */
const SEASON_START_MONTH: Record<Season, number> = { winter: 1, spring: 3, summer: 6, fall: 9 };

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export const PlanDateSchema = z
  .object({
    year: z
      .number("Enter a year.")
      .int("Enter a four-digit year.")
      .min(1800, "Enter a four-digit year.")
      .max(2300, "Enter a four-digit year."),
    season: z.enum(SEASONS).optional(),
    month: z.number().int().min(1).max(12).optional(),
    day: z.number().int().min(1, "Enter a day from 1 to 31.").max(31, "Enter a day from 1 to 31.").optional(),
  })
  .refine((date) => !(date.season && date.month), {
    message: "A date has a season or a month, not both.",
  })
  .refine((date) => date.day === undefined || date.month !== undefined, {
    message: "A day needs a month.",
  })
  .refine(
    (date) =>
      date.day === undefined ||
      date.month === undefined ||
      date.day <= daysInMonth(date.year, date.month),
    { message: "That month doesn't have that many days." },
  );

export type PlanDate = z.infer<typeof PlanDateSchema>;

/**
 * "2026", "Fall 2026", "Winter 2026–27", "October 2026", "October 15, 2026".
 * Winter runs December to February, so it's written with both years
 * (docs/timeline.md): a stored Winter 2027 is the winter that ends in 2027.
 */
export function formatPlanDate(date: PlanDate): string {
  if (date.season === "winter") return `Winter ${winterYears(date.year)}`;
  if (date.season) return `${date.season[0]!.toUpperCase()}${date.season.slice(1)} ${date.year}`;
  if (date.month === undefined) return String(date.year);
  const month = MONTH_NAMES[date.month - 1];
  return date.day === undefined ? `${month} ${date.year}` : `${month} ${date.day}, ${date.year}`;
}

/** The winter that ends in `year`, in both years: 2027 → "2026–27"; 2000 → "1999–2000". */
export function winterYears(year: number): string {
  const start = year - 1;
  const sameCentury = Math.floor(start / 100) === Math.floor(year / 100);
  return `${start}–${sameCentury ? String(year).slice(-2) : year}`;
}

export function monthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? "";
}

/**
 * A sortable "YYYY-MM-DD" for the start of the span the date names: a bare
 * year sorts at January 1, a season at the first of its starting month, a
 * month at its first day.
 */
export function planDateSortKey(date: PlanDate): string {
  const month = date.month ?? (date.season ? SEASON_START_MONTH[date.season] : 1);
  const day = date.day ?? 1;
  return `${String(date.year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Orders plan dates by `planDateSortKey`; for `Array.prototype.sort`. */
export function comparePlanDates(a: PlanDate, b: PlanDate): number {
  const keyA = planDateSortKey(a);
  const keyB = planDateSortKey(b);
  return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
}

/** A season of a year: "Fall 2026". Stored by reminders (docs/reminders.md) as the season last marked done. */
export const SeasonRefSchema = z.object({ year: z.number().int(), season: z.enum(SEASONS) });
export type SeasonRef = z.infer<typeof SeasonRefSchema>;

const SEASON_ORDER: Record<Season, number> = { winter: 0, spring: 1, summer: 2, fall: 3 };

/**
 * The season a month falls in: spring is March to May, summer June to
 * August, fall September to November. December belongs to the coming
 * winter, so December 2026 is in Winter 2027 (docs/timeline.md).
 */
export function seasonOfMonth(year: number, month: number): SeasonRef {
  if (month === 12) return { year: year + 1, season: "winter" };
  if (month <= 2) return { year, season: "winter" };
  if (month <= 5) return { year, season: "spring" };
  if (month <= 8) return { year, season: "summer" };
  return { year, season: "fall" };
}

/** The season a plan date names or falls in, or `null` for a bare year. */
export function planDateSeason(date: PlanDate): SeasonRef | null {
  if (date.season) return { year: date.year, season: date.season };
  if (date.month !== undefined) return seasonOfMonth(date.year, date.month);
  return null;
}

/** Seasons as consecutive numbers, so they can be compared and counted. */
export function seasonIndex(ref: SeasonRef): number {
  return ref.year * 4 + SEASON_ORDER[ref.season];
}

export function seasonFromIndex(index: number): SeasonRef {
  return { year: Math.floor(index / 4), season: SEASONS[((index % 4) + 4) % 4]! };
}

/** "Fall 2026". */
export function formatSeason(ref: SeasonRef): string {
  return formatPlanDate({ year: ref.year, season: ref.season });
}

/**
 * A sortable "YYYY-MM-DD" for the last day of the span the date names: a
 * bare year ends December 31, a season the last day of its last month
 * (Winter 2027 ends in February 2027), a month its last day.
 */
export function planDateEnd(date: PlanDate): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = (year: number, month: number, day: number) => `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
  if (date.day !== undefined && date.month !== undefined) return ymd(date.year, date.month, date.day);
  if (date.month !== undefined) return ymd(date.year, date.month, daysInMonth(date.year, date.month));
  if (date.season) {
    const lastMonth = { winter: 2, spring: 5, summer: 8, fall: 11 }[date.season];
    return ymd(date.year, lastMonth, daysInMonth(date.year, lastMonth));
  }
  return ymd(date.year, 12, 31);
}
