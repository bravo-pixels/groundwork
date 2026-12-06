import { describe, expect, it } from "vitest";
import {
  comparePlanDates,
  formatPlanDate,
  formatSeason,
  planDateEnd,
  PlanDateSchema,
  planDateSeason,
  planDateSortKey,
  seasonFromIndex,
  seasonIndex,
  seasonOfMonth,
  type PlanDate,
} from "./planDate";

describe("PlanDateSchema", () => {
  it.each<[string, PlanDate]>([
    ["a bare year", { year: 2026 }],
    ["a season", { year: 2026, season: "fall" }],
    ["a month", { year: 2026, month: 10 }],
    ["a day", { year: 2026, month: 10, day: 15 }],
    ["Feb 29 in a leap year", { year: 2028, month: 2, day: 29 }],
  ])("accepts %s", (_, date) => {
    expect(PlanDateSchema.safeParse(date).success).toBe(true);
  });

  it.each<[string, unknown]>([
    ["a season and a month together", { year: 2026, season: "fall", month: 10 }],
    ["a day without a month", { year: 2026, day: 15 }],
    ["a day with a season", { year: 2026, season: "spring", day: 3 }],
    ["Feb 29 outside a leap year", { year: 2026, month: 2, day: 29 }],
    ["April 31", { year: 2026, month: 4, day: 31 }],
    ["month 13", { year: 2026, month: 13 }],
    ["an unknown season", { year: 2026, season: "monsoon" }],
    ["a fractional year", { year: 2026.5 }],
  ])("rejects %s", (_, date) => {
    expect(PlanDateSchema.safeParse(date).success).toBe(false);
  });
});

describe("formatPlanDate", () => {
  it("writes each precision the way a person would", () => {
    expect(formatPlanDate({ year: 2026 })).toBe("2026");
    expect(formatPlanDate({ year: 2016, season: "fall" })).toBe("Fall 2016");
    expect(formatPlanDate({ year: 2026, month: 10 })).toBe("October 2026");
    expect(formatPlanDate({ year: 2026, month: 10, day: 15 })).toBe("October 15, 2026");
  });

  it("writes winter with both years, since it runs December to February", () => {
    expect(formatPlanDate({ year: 2027, season: "winter" })).toBe("Winter 2026–27");
    expect(formatPlanDate({ year: 2000, season: "winter" })).toBe("Winter 1999–2000");
  });
});

describe("planDateSortKey / comparePlanDates", () => {
  it("places each date at the start of the span it names", () => {
    expect(planDateSortKey({ year: 2026 })).toBe("2026-01-01");
    expect(planDateSortKey({ year: 2026, season: "winter" })).toBe("2026-01-01");
    expect(planDateSortKey({ year: 2026, season: "spring" })).toBe("2026-03-01");
    expect(planDateSortKey({ year: 2026, season: "summer" })).toBe("2026-06-01");
    expect(planDateSortKey({ year: 2026, season: "fall" })).toBe("2026-09-01");
    expect(planDateSortKey({ year: 2026, month: 10, day: 5 })).toBe("2026-10-05");
  });

  it("sorts mixed precisions into calendar order", () => {
    const dates: PlanDate[] = [
      { year: 2027, season: "spring" },
      { year: 2026, month: 10, day: 15 },
      { year: 2026, season: "fall" },
      { year: 2026 },
    ];
    expect(dates.sort(comparePlanDates).map(formatPlanDate)).toEqual([
      "2026",
      "Fall 2026",
      "October 15, 2026",
      "Spring 2027",
    ]);
  });
});

describe("seasons", () => {
  it("places months in their seasons, with December in the coming winter", () => {
    expect(seasonOfMonth(2026, 1)).toEqual({ year: 2026, season: "winter" });
    expect(seasonOfMonth(2026, 2)).toEqual({ year: 2026, season: "winter" });
    expect(seasonOfMonth(2026, 3)).toEqual({ year: 2026, season: "spring" });
    expect(seasonOfMonth(2026, 6)).toEqual({ year: 2026, season: "summer" });
    expect(seasonOfMonth(2026, 11)).toEqual({ year: 2026, season: "fall" });
    expect(seasonOfMonth(2026, 12)).toEqual({ year: 2027, season: "winter" });
  });

  it("knows a date's season, but not a bare year's", () => {
    expect(planDateSeason({ year: 2026, season: "fall" })).toEqual({ year: 2026, season: "fall" });
    expect(planDateSeason({ year: 2027, month: 6, day: 30 })).toEqual({ year: 2027, season: "summer" });
    expect(planDateSeason({ year: 2028 })).toBeNull();
  });

  it("numbers seasons in order, across years", () => {
    const fall = seasonIndex({ year: 2026, season: "fall" });
    expect(seasonIndex({ year: 2027, season: "winter" })).toBe(fall + 1);
    expect(seasonFromIndex(fall + 1)).toEqual({ year: 2027, season: "winter" });
    expect(formatSeason(seasonFromIndex(fall))).toBe("Fall 2026");
  });
});

describe("planDateEnd", () => {
  it("is the last day of the span the date names", () => {
    expect(planDateEnd({ year: 2026, month: 10, day: 15 })).toBe("2026-10-15");
    expect(planDateEnd({ year: 2026, month: 2 })).toBe("2026-02-28");
    expect(planDateEnd({ year: 2028, month: 2 })).toBe("2028-02-29");
    expect(planDateEnd({ year: 2026, season: "fall" })).toBe("2026-11-30");
    expect(planDateEnd({ year: 2027, season: "winter" })).toBe("2027-02-28");
    expect(planDateEnd({ year: 2026 })).toBe("2026-12-31");
  });
});
