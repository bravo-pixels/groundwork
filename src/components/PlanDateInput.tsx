import { useState } from "react";
import { Input } from "@/components/ui/input";
import { monthName, SEASONS, type PlanDate, type Season } from "@/lib/schema/planDate";

/**
 * Enters a plan date — a year, optionally narrowed to a season, a month, or a
 * day (see `planDate.ts`). Hands its parent whatever the user has typed, even
 * if it isn't a valid date yet (say, a two-digit year): the form's schema
 * reports what's wrong, the same as any other field. Clearing the year
 * clears the whole date.
 * Shared by every plan date field: the cover date, assessment dates, and
 * later action and monitoring dates.
 */

type Narrowing = "" | `season:${Season}` | `month:${number}`;

function narrowingOf(date: PlanDate | null): Narrowing {
  if (date?.season) return `season:${date.season}`;
  if (date?.month !== undefined) return `month:${date.month}`;
  return "";
}

function parseNumber(text: string): number | undefined {
  return text.trim() === "" ? undefined : Number(text);
}

interface PlanDateInputProps {
  id: string;
  value: PlanDate | null;
  onChange: (value: PlanDate | null) => void;
  onBlur?: () => void;
  invalid?: boolean;
  /** Id of the element holding this field's error message, if any. */
  describedBy?: string;
}

export function PlanDateInput({ id, value, onChange, onBlur, invalid, describedBy }: PlanDateInputProps) {
  // Year and day are kept as typed, so a half-typed "20" stays on screen.
  const [yearText, setYearText] = useState(value ? String(value.year) : "");
  const [dayText, setDayText] = useState(value?.day !== undefined ? String(value.day) : "");
  const narrowing = narrowingOf(value);
  const hasMonth = narrowing.startsWith("month:");

  function emit(next: { year: string; narrowing: Narrowing; day: string }) {
    const year = parseNumber(next.year);
    if (year === undefined) {
      onChange(null);
      return;
    }
    const date: PlanDate = { year };
    if (next.narrowing.startsWith("season:")) {
      date.season = next.narrowing.slice("season:".length) as Season;
    } else if (next.narrowing.startsWith("month:")) {
      date.month = Number(next.narrowing.slice("month:".length));
      const day = parseNumber(next.day);
      if (day !== undefined) date.day = day;
    }
    onChange(date);
  }

  const inputProps = { "aria-invalid": invalid, "aria-describedby": describedBy, onBlur };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="grid gap-1">
        <label htmlFor={`${id}-year`} className="text-xs text-muted-foreground">
          Year
        </label>
        <Input
          id={`${id}-year`}
          inputMode="numeric"
          className="w-24"
          value={yearText}
          onChange={(event) => {
            setYearText(event.target.value);
            emit({ year: event.target.value, narrowing, day: dayText });
          }}
          {...inputProps}
        />
      </div>

      <div className="grid gap-1">
        <label htmlFor={`${id}-narrowing`} className="text-xs text-muted-foreground">
          Season or month <span className="sr-only">(optional)</span>
        </label>
        <select
          id={`${id}-narrowing`}
          className="h-9 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
          value={narrowing}
          disabled={yearText.trim() === ""}
          onChange={(event) => {
            const next = event.target.value as Narrowing;
            if (!next.startsWith("month:")) setDayText("");
            emit({ year: yearText, narrowing: next, day: next.startsWith("month:") ? dayText : "" });
          }}
          {...inputProps}
        >
          <option value="">Whole year</option>
          <optgroup label="Season">
            {SEASONS.map((season) => (
              <option key={season} value={`season:${season}`}>
                {season === "winter" ? "Winter (Dec–Feb)" : season[0]!.toUpperCase() + season.slice(1)}
              </option>
            ))}
          </optgroup>
          <optgroup label="Month">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
              <option key={month} value={`month:${month}`}>
                {monthName(month)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {hasMonth && (
        <div className="grid gap-1">
          <label htmlFor={`${id}-day`} className="text-xs text-muted-foreground">
            Day <span className="sr-only">(optional)</span>
          </label>
          <Input
            id={`${id}-day`}
            inputMode="numeric"
            className="w-16"
            value={dayText}
            onChange={(event) => {
              setDayText(event.target.value);
              emit({ year: yearText, narrowing, day: event.target.value });
            }}
            {...inputProps}
          />
        </div>
      )}
    </div>
  );
}
