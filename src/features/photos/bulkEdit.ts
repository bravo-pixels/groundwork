import type { Photo, Place } from "@/lib/schema/photo";
import type { PhotoChanges } from "@/stores/plan";
import { hasTag, tidyTag, withoutTag, withTag } from "./photoTags";

/**
 * Changing several photos at once from the Photos page's selection bar
 * (docs/photos.md, *Grid and list, and changing several photos at once*):
 * tags added or taken off, or places added. Captions and dates are only ever
 * changed one photo at a time.
 */
export type BulkChange =
  | { kind: "addTags"; tags: string[] }
  | { kind: "removeTags"; tags: string[] }
  | { kind: "addPlaces"; places: Place[] };

export interface PhotoUpdate {
  id: string;
  changes: PhotoChanges;
}

/** What `change` does to each of `photos` — only those it actually changes. */
export function bulkUpdates(photos: Photo[], change: BulkChange): PhotoUpdate[] {
  const updates: PhotoUpdate[] = [];
  for (const photo of photos) {
    if (change.kind === "addTags") {
      const tags = change.tags.reduce(withTag, photo.tags);
      if (tags.length !== photo.tags.length) updates.push({ id: photo.id, changes: { tags } });
    } else if (change.kind === "removeTags") {
      const tags = change.tags.reduce(withoutTag, photo.tags);
      if (tags.length !== photo.tags.length) updates.push({ id: photo.id, changes: { tags } });
    } else {
      const missing = change.places.filter((place) => !photo.places.includes(place));
      if (missing.length > 0) updates.push({ id: photo.id, changes: { places: [...photo.places, ...missing] } });
    }
  }
  return updates;
}

/** The tags on any of these photos, A–Z by how they're compared, each spelled as first met. */
export function tagsOn(photos: Photo[]): string[] {
  const tags: string[] = [];
  for (const photo of photos) {
    for (const tag of photo.tags) if (tidyTag(tag) && !hasTag(tags, tag)) tags.push(tidyTag(tag));
  }
  return tags.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/** "1 photo", "3 photos". */
export function photoCount(count: number): string {
  return count === 1 ? "1 photo" : `${count} photos`;
}

/** "wildlife", "wildlife and deer", "wildlife, deer and oak". */
export function listText(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * What the bar says once a change is saved: "Added wildlife to 6 photos.",
 * then how many of the `of` selected were left alone because they already
 * had it — or, when none needed it, that nothing changed.
 */
export function bulkDoneText(change: BulkChange, names: string[], changed: number, of: number): string {
  const what = listText(names);
  if (changed === 0) {
    if (change.kind === "removeTags") return `None of them had ${what}.`;
    return change.kind === "addTags" ? `They all had ${what} already.` : `They were all in ${what} already.`;
  }
  const rest = of - changed;
  const restText = rest === 0 ? "" : ` The other ${rest === 1 ? "one" : rest} ${restVerb(change, rest, names)}.`;
  if (change.kind === "addTags") return `Added ${what} to ${photoCount(changed)}.${restText}`;
  if (change.kind === "removeTags") return `Took ${what} off ${photoCount(changed)}.${restText}`;
  return `Put ${photoCount(changed)} in ${what}.${restText}`;
}

function restVerb(change: BulkChange, rest: number, names: string[]): string {
  const it = names.length === 1 ? "it" : "them";
  if (change.kind === "addTags") return `had ${it} already`;
  if (change.kind === "removeTags") return `didn't have ${it}`;
  return rest === 1 ? "was there already" : "were there already";
}

/**
 * The photos from `anchor` to `target` in `order`, both included — what a
 * Shift-click ticks. Just `target` if `anchor` isn't in the order.
 */
export function rangeBetween(order: string[], anchor: string | null, target: string): string[] {
  const from = anchor === null ? -1 : order.indexOf(anchor);
  const to = order.indexOf(target);
  if (from === -1 || to === -1) return [target];
  return order.slice(Math.min(from, to), Math.max(from, to) + 1);
}
