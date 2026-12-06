import type { PrintOption } from "./printSections";

/** A group of tick boxes in the print toolbar — which sections, or which worksheets. */
export function PrintChoices<Id extends string>({
  legend,
  options,
  selected,
  onChange,
}: {
  legend: string;
  options: PrintOption<Id>[];
  selected: Id[];
  onChange: (next: Id[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-foreground">{legend}</legend>
      <div className="grid gap-1.5">
        {options.map((option) => (
          <label key={option.id} className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={selected.includes(option.id)}
              onChange={(event) =>
                onChange(
                  event.target.checked ? [...selected, option.id] : selected.filter((id) => id !== option.id),
                )
              }
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
