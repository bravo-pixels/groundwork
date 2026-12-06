import { Button } from "@/components/ui/button";
import type { RowRef } from "./derive";

/**
 * Worksheet rows offered for adding to a list — concerns, "Not sure" items,
 * practices to follow up. Shown below the list they add to, and only the rows
 * not in it yet: adding one moves it into the list, and removing it from the
 * list brings it back here (see docs/assessments.md, "Lists and suggestions").
 */
export function Suggestions({
  title,
  rows,
  emptyText,
  isAdded,
  addLabel,
  onAdd,
  describe,
}: {
  title: string;
  rows: RowRef[];
  emptyText: string;
  isAdded: (row: RowRef) => boolean;
  addLabel: string;
  onAdd: (row: RowRef) => void;
  /** Extra words after a row's label, e.g. its answer. */
  describe?: (row: RowRef) => string;
}) {
  const remaining = rows.filter((row) => !isAdded(row));
  const added = rows.length - remaining.length;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-card-foreground">
      <p className="text-xs text-muted-foreground">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{emptyText}</p>
      ) : remaining.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">All of these are in your list above.</p>
      ) : (
        <ul className="mt-1 flex flex-col">
          {remaining.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-1 text-sm">
              <span>
                {row.label}
                {row.section && (
                  <span className="text-muted-foreground">
                    {" "}
                    — {row.section}
                    {describe?.(row) ? `, ${describe(row)}` : ""}
                  </span>
                )}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 shrink-0 px-2 text-xs"
                aria-label={`${addLabel}: ${row.label}`}
                onClick={() => onAdd(row)}
              >
                {addLabel}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {added > 0 && remaining.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {added === 1 ? "1 of these is" : `${added} of these are`} in your list above.
        </p>
      )}
    </div>
  );
}
