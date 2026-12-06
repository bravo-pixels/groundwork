interface FilterChipProps {
  label: string;
  count: number;
  on: boolean;
  onToggle: (on: boolean) => void;
}

/** One place or tag to narrow the photos by; pressed while it's chosen. */
export function FilterChip({ label, count, on, onToggle }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onToggle(!on)}
      className={
        "rounded-md border px-2 py-0.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 " +
        (on ? "border-foreground/50 bg-muted text-foreground" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground")
      }
    >
      {label} <span className="tabular-nums">· {count}</span>
    </button>
  );
}
