/**
 * Ruled lines where a field is blank, so a printed plan can be filled in by
 * hand (docs/printing.md, "Empty fields").
 */
export function WritingLines({ count = 1 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-7 border-b border-foreground/40" />
      ))}
    </div>
  );
}
