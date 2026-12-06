import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { cn } from "@/lib/utils";

interface ListEditorProps<T extends { id: string; text: string }> {
  items: T[];
  onChange: (items: T[]) => void;
  /** Names each line for screen readers: "Concern 2". */
  itemLabel: string;
  addLabel: string;
  emptyText: string;
  /** Number the lines — for lists where order means priority. */
  numbered?: boolean;
  /** A new, blank line. Plain lines (`{ id, text }`) by default. */
  newItem?: (id: string) => T;
  /** Shown before a line's text box — e.g. a step's "done" checkbox. */
  lead?: (item: T, update: (changes: Partial<T>) => void) => ReactNode;
  /** Shown under a line — e.g. a goal's categories, or the action a follow-up became. */
  extra?: (item: T, update: (changes: Partial<T>) => void) => ReactNode;
}

/**
 * An ordered list the user writes: concerns, topics, goals, follow-ups. Lines
 * can be reordered — dragged by their grip, or moved with the up and down
 * buttons (the keyboard way) — and removed; a blank line is dropped when the
 * step saves (see `withoutBlanks`).
 */
export function ListEditor<T extends { id: string; text: string }>({
  items,
  onChange,
  itemLabel,
  addLabel,
  emptyText,
  numbered,
  newItem = (id) => ({ id, text: "" }) as T,
  lead,
  extra,
}: ListEditorProps<T>) {
  const focusId = useRef<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  // While dragging: the line picked up, and the line it would land on.
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const canDrag = items.length > 1;

  function endDrag() {
    setDragFrom(null);
    setDragOver(null);
  }

  useEffect(() => {
    if (!focusId.current) return;
    listRef.current?.querySelector<HTMLTextAreaElement>(`[data-item="${focusId.current}"]`)?.focus();
    focusId.current = null;
  }, [items]);

  function move(from: number, to: number) {
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  }

  function add() {
    const id = crypto.randomUUID();
    focusId.current = id;
    onChange([...items, newItem(id)]);
  }

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ol ref={listRef} className="flex flex-col gap-2">
          {items.map((item, i) => {
            const name = `${itemLabel} ${i + 1}`;
            const update = (changes: Partial<T>) =>
              onChange(items.map((other) => (other.id === item.id ? { ...other, ...changes } : other)));
            return (
              <li
                key={item.id}
                className={cn(
                  "flex flex-col gap-1 rounded-md",
                  dragFrom === i && "opacity-50",
                  // A line where the dragged one will land: above this line moving up, below it moving down.
                  dragOver === i && dragFrom !== null && dragFrom > i && "shadow-[0_-2px_0_0_var(--color-primary)]",
                  dragOver === i && dragFrom !== null && dragFrom < i && "shadow-[0_2px_0_0_var(--color-primary)]",
                )}
                onDragOver={(event) => {
                  if (dragFrom === null) return;
                  event.preventDefault();
                  setDragOver(i);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragFrom !== null && dragFrom !== i) move(dragFrom, i);
                  endDrag();
                }}
              >
                <div className="flex items-start gap-1">
                  {canDrag && (
                    // Mouse only, so hidden from assistive tech — the up and down buttons do the same from the keyboard.
                    <span
                      draggable
                      aria-hidden="true"
                      title="Drag to reorder"
                      data-drag-handle={item.id}
                      className="flex h-9 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", item.id);
                        const row = event.currentTarget.closest("li");
                        if (row) event.dataTransfer.setDragImage(row, 16, row.offsetHeight / 2);
                        setDragFrom(i);
                      }}
                      onDragEnd={endDrag}
                    >
                      <GripVertical className="size-4" />
                    </span>
                  )}
                  {numbered && <span className="w-5 shrink-0 text-right text-sm leading-9 text-muted-foreground">{i + 1}.</span>}
                  {lead && <span className="flex h-9 shrink-0 items-center">{lead(item, update)}</span>}
                  <WrappingInput
                    data-item={item.id}
                    aria-label={name}
                    value={item.text}
                    onChange={(event) => update({ text: event.target.value } as Partial<T>)}
                  />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${name} down`}
                    disabled={i === items.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    onClick={() => onChange(items.filter((other) => other.id !== item.id))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
                {extra && (
                  // Lined up under the text box, past the grip and the number.
                  <div className={canDrag && numbered ? "pl-12" : canDrag || numbered ? "pl-6" : ""}>{extra(item, update)}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div>
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus aria-hidden="true" />
          {addLabel}
        </Button>
      </div>
    </div>
  );
}
