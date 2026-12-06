import type { ListItem } from "@/lib/schema/assessment";
import { WritingLines } from "./WritingLines";

/** A numbered list the user wrote — or, if empty, numbered lines to write on. */
export function PrintList({ items, blankLines = 3 }: { items: ListItem[]; blankLines?: number }) {
  if (items.length === 0) {
    return (
      <div className="font-serif">
        <span className="sr-only">None listed</span>
        <ol aria-hidden="true">
          {Array.from({ length: blankLines }, (_, i) => (
            <li key={i} className="flex items-end gap-2">
              <span className="w-5 pb-1 text-right">{i + 1}.</span>
              <div className="flex-1">
                <WritingLines />
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <ol className="list-decimal pl-6 font-serif">
      {items.map((item) => (
        <li key={item.id} className="py-0.5 break-inside-avoid">
          {item.text}
        </li>
      ))}
    </ol>
  );
}
