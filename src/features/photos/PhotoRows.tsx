import type { ReactNode } from "react";
import { PrintHeading } from "@/features/export/PrintHeading";
import { cn } from "@/lib/utils";

interface PhotoRowsProps {
  /** One printed photo (or framed space) each. */
  items: ReactNode[];
  columns: 2 | 3;
  /** Kept on the same sheet as the first row. */
  heading?: string | null;
}

/**
 * Photos on paper, in rows that never split across sheets. Each row is a
 * block of inline blocks, not a grid: WebKit, which prints the app, cuts
 * through a grid's pictures and captions (docs/printing.md, *Page breaks*).
 */
export function PhotoRows({ items, columns, heading }: PhotoRowsProps) {
  const rows = Array.from({ length: Math.ceil(items.length / columns) }, (_, i) => items.slice(i * columns, (i + 1) * columns));
  return (
    <div className="space-y-4">
      {rows.map((row, i) => (
        <div key={i} className="break-inside-avoid">
          {i === 0 && heading && (
            <div className="mb-2">
              <PrintHeading>{heading}</PrintHeading>
            </div>
          )}
          {row.map((item, j) => (
            <div
              key={j}
              className={cn("inline-block align-top", j > 0 && (columns === 2 ? "ml-6" : "ml-4"), columns === 2 ? "w-[calc((100%-1.5rem)/2)]" : "w-[calc((100%-2rem)/3)]")}
            >
              {item}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
