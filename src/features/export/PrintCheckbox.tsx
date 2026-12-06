/** A printed tick box — ticked for the answer chosen, empty for writing in. */
export function PrintCheckbox({ checked, label }: { checked: boolean; label: string }) {
  return (
    <span
      role="img"
      aria-label={checked ? `${label}: chosen` : `${label}: not chosen`}
      className="inline-flex size-3.5 items-center justify-center border border-foreground text-[0.7rem] leading-none"
    >
      {checked ? "✓" : ""}
    </span>
  );
}
