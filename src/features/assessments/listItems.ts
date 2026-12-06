import type { ListItem } from "@/lib/schema/assessment";

/** Lines left blank aren't saved. */
export function withoutBlanks(items: ListItem[]): ListItem[] {
  return items.map((item) => ({ ...item, text: item.text.trim() })).filter((item) => item.text !== "");
}

/** A new line added from a worksheet row. */
export function itemFrom(rowId: string, text: string): ListItem {
  return { id: crypto.randomUUID(), text, from: rowId };
}
