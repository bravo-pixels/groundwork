import { SEASONS, type Season } from "@/lib/schema/planDate";

interface SeasonChoiceProps {
  id: string;
  legend: string;
  value: Season[];
  onChange: (seasons: Season[]) => void;
}

/** "Remind me each…" with the four seasons, for repeating reminders (docs/reminders.md). */
export function SeasonChoice({ id, legend, value, onChange }: SeasonChoiceProps) {
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <legend className="mb-1 text-sm text-foreground">{legend}</legend>
      {SEASONS.map((season) => {
        const checked = value.includes(season);
        return (
          <span key={season} className="flex items-center gap-1.5">
            <input
              id={`${id}-${season}`}
              type="checkbox"
              className="size-4 accent-primary"
              checked={checked}
              onChange={() => onChange(checked ? value.filter((s) => s !== season) : SEASONS.filter((s) => s === season || value.includes(s)))}
            />
            <label htmlFor={`${id}-${season}`} className="text-sm text-foreground">
              {season === "winter" ? "Winter (Dec–Feb)" : season[0]!.toUpperCase() + season.slice(1)}
            </label>
          </span>
        );
      })}
    </fieldset>
  );
}
