import type { ReactNode } from "react";
import { WritingLines } from "./WritingLines";

/** One labelled field of a printed form — its value, or a line to write on. */
export function PrintField({ label, children }: { label: string; children?: ReactNode }) {
  const blank = children === undefined || children === null || children === "";
  return (
    <div className="grid grid-cols-[11rem_1fr] items-end gap-x-4 break-inside-avoid">
      <dt className="pb-1 font-sans text-xs font-medium">{label}</dt>
      <dd className="min-h-7 font-serif whitespace-pre-line">
        {blank ? (
          <>
            <span className="sr-only">Not filled in</span>
            <WritingLines />
          </>
        ) : (
          <span className="block border-b border-foreground/20 pb-1">{children}</span>
        )}
      </dd>
    </div>
  );
}
