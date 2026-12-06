import { fold } from "@/lib/search";
import { TAG_LENGTH, type Photo } from "@/lib/schema/photo";
import { newestFirst } from "./photoList";

/**
 * Photo tags: words the person files photos under (docs/photos.md, *Tags*).
 * A tag is stored as typed and matched ignoring capitals and accents, so
 * "Wildlife" and "wildlife" are one tag. There's no list of tags to keep: a
 * tag exists while a photo has it.
 */

/** What two tags are compared by: "Élan " → "elan". */
export function tagKey(tag: string): string {
  return fold(tidyTag(tag));
}

/** Spaces trimmed and run together, cut to the longest a tag can be. */
export function tidyTag(tag: string): string {
  return tag.trim().replace(/\s+/g, " ").slice(0, TAG_LENGTH).trim();
}

/** `tags` with `tag` added at the end, unless it's empty or already there in some spelling. */
export function withTag(tags: string[], tag: string): string[] {
  const tidy = tidyTag(tag);
  if (!tidy || hasTag(tags, tidy)) return tags;
  return [...tags, tidy];
}

/** `tags` without `tag`, in any spelling. */
export function withoutTag(tags: string[], tag: string): string[] {
  const key = tagKey(tag);
  return tags.filter((existing) => tagKey(existing) !== key);
}

export function hasTag(tags: string[], tag: string): boolean {
  const key = tagKey(tag);
  return tags.some((existing) => tagKey(existing) === key);
}

export interface TagCount {
  /** How the tag shows: the spelling most photos use (the first met, on a tie). */
  tag: string;
  key: string;
  count: number;
}

/** Every tag on these photos, A–Z, each with how many photos have it. */
export function tagsWithPhotos(photos: Photo[]): TagCount[] {
  const byKey = new Map<string, { spellings: Map<string, number>; count: number }>();
  for (const photo of photos) {
    const seen = new Set<string>();
    for (const tag of photo.tags) {
      const key = tagKey(tag);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const entry = byKey.get(key) ?? { spellings: new Map<string, number>(), count: 0 };
      entry.count += 1;
      const tidy = tidyTag(tag);
      entry.spellings.set(tidy, (entry.spellings.get(tidy) ?? 0) + 1);
      byKey.set(key, entry);
    }
  }
  return [...byKey.entries()]
    .map(([key, { spellings, count }]) => {
      let tag = "";
      let most = 0;
      for (const [spelling, uses] of spellings) {
        if (uses > most) {
          tag = spelling;
          most = uses;
        }
      }
      return { tag, key, count };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * The tags to offer while typing in a photo's Tags box: the plan's tags that
 * start with what's typed (then those that have it anywhere), most used
 * first, leaving out the ones the photo already has. Nothing until something
 * is typed.
 */
export function tagSuggestions(all: TagCount[], current: string[], typed: string, limit = 6): TagCount[] {
  const key = tagKey(typed);
  if (!key) return [];
  const open = all.filter((entry) => !hasTag(current, entry.tag));
  const byUse = (a: TagCount, b: TagCount) => b.count - a.count || a.key.localeCompare(b.key);
  const starting = open.filter((entry) => entry.key.startsWith(key)).sort(byUse);
  const containing = open.filter((entry) => !entry.key.startsWith(key) && entry.key.includes(key)).sort(byUse);
  return [...starting, ...containing].slice(0, limit);
}

/** The photos that have every one of `tags` (all photos for none). */
export function photosTagged(photos: Photo[], tags: string[]): Photo[] {
  if (tags.length === 0) return photos;
  return photos.filter((photo) => tags.every((tag) => hasTag(photo.tags, tag)));
}

export interface TagGroup {
  /** The tag, or "No tags". */
  heading: string;
  photos: Photo[];
}

/**
 * Photos arranged by tag: one group per tag, A–Z, each newest first; a photo
 * with two tags is in both groups. Photos with no tags are last.
 */
export function byTag(photos: Photo[]): TagGroup[] {
  const sorted = newestFirst(photos);
  const groups: TagGroup[] = tagsWithPhotos(photos).map((entry) => ({
    heading: entry.tag,
    photos: sorted.filter((photo) => photo.tags.some((tag) => tagKey(tag) === entry.key)),
  }));
  const untagged = sorted.filter((photo) => photo.tags.every((tag) => !tagKey(tag)));
  if (untagged.length > 0) groups.push({ heading: "No tags", photos: untagged });
  return groups;
}

/** The Photos page showing only the photos with this tag: `/photos?tag=wildlife`. */
export function tagPath(tag: string): string {
  return `/photos?${new URLSearchParams({ tag: tidyTag(tag) }).toString()}`;
}
