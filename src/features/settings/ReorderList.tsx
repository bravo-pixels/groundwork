import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ReorderListProps {
  items: { id: string; label: string }[];
  /** Puts the item at `from` at `to`. */
  onMove: (from: number, to: number) => void;
  /** Names the list for screen readers: "Groups", "Pages in Your plan". */
  label: string;
  /** Shown under an item — a group's pages. */
  below?: (id: string) => ReactNode;
  /** Smaller text, for a list inside another. */
  nested?: boolean;
}

/**
 * Lines to put in order, each dragged by its grip or moved with the up and
 * down buttons (the keyboard way) — the same control as `ListEditor`, for
 * names rather than text the person writes.
 */
export function ReorderList({ items, onMove, label, below, nested }: ReorderListProps) {
  // While dragging: the line picked up, and the line it would land on.
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  function endDrag() {
    setDragFrom(null);
    setDragOver(null);
  }

  return (
    <ol aria-label={label} className={cn("flex flex-col", nested ? "gap-0.5" : "gap-2")}>
      {items.map((item, i) => (
        <li
          key={item.id}
          className={cn(
            "flex flex-col rounded-md",
            !nested && "border border-border px-2 py-1.5",
            dragFrom === i && "opacity-50",
            // Where the dragged line will land: above this one moving up, below it moving down.
            dragOver === i && dragFrom !== null && dragFrom > i && "shadow-[0_-2px_0_0_var(--color-primary)]",
            dragOver === i && dragFrom !== null && dragFrom < i && "shadow-[0_2px_0_0_var(--color-primary)]",
          )}
          onDragOver={(event) => {
            // A drag from another list (a group's pages inside a group) isn't this list's.
            if (dragFrom === null) return;
            event.preventDefault();
            event.stopPropagation();
            setDragOver(i);
          }}
          onDrop={(event) => {
            if (dragFrom === null) return;
            event.preventDefault();
            event.stopPropagation();
            if (dragFrom !== i) onMove(dragFrom, i);
            endDrag();
          }}
        >
          <div className="flex items-center gap-1">
            {/* Mouse only, so hidden from assistive tech — the up and down buttons do the same from the keyboard. */}
            <span
              draggable
              aria-hidden="true"
              title="Drag to reorder"
              data-drag-handle={item.id}
              className="flex h-8 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
              onDragStart={(event) => {
                event.stopPropagation();
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", item.id);
                const row = event.currentTarget.closest("li");
                if (row) event.dataTransfer.setDragImage(row, 16, 16);
                setDragFrom(i);
              }}
              onDragEnd={endDrag}
            >
              <GripVertical className="size-4" />
            </span>
            <span className={cn("flex-1", nested ? "text-sm text-foreground" : "text-sm font-medium text-foreground")}>
              {item.label}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move ${item.label} up`}
              disabled={i === 0}
              onClick={() => onMove(i, i - 1)}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Move ${item.label} down`}
              disabled={i === items.length - 1}
              onClick={() => onMove(i, i + 1)}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
          </div>
          {below?.(item.id)}
        </li>
      ))}
    </ol>
  );
}
