import type { ProgramLinkChange, References } from "@/lib/schema/references";

type Changes = References["programLinks"];

function upsert(changes: Changes, key: string, next: Omit<ProgramLinkChange, "of" | "updatedAt">): Changes {
  const others = changes.filter((c) => c.of !== key);
  // Nothing left to change: drop the entry, so the program's link shows as shipped.
  if (next.title === null && next.url === null && !next.retired) return others;
  return [...others, { of: key, ...next, updatedAt: new Date().toISOString() }];
}

/** A corrected title and address; a field equal to the program's own is kept as the program's. */
export function correctLink(
  changes: Changes,
  key: string,
  original: { title: string; url: string | null },
  fields: { title: string; url: string },
): Changes {
  const existing = changes.find((c) => c.of === key);
  return upsert(changes, key, {
    title: fields.title === original.title ? null : fields.title,
    url: fields.url === (original.url ?? "") || fields.url === "" ? null : fields.url,
    retired: existing?.retired ?? false,
  });
}

/** Marked as no longer working; any correction is kept, in case it's restored. */
export function retireLink(changes: Changes, key: string): Changes {
  const existing = changes.find((c) => c.of === key);
  return upsert(changes, key, { title: existing?.title ?? null, url: existing?.url ?? null, retired: true });
}

/** Back to the program's link as shipped. */
export function restoreLink(changes: Changes, key: string): Changes {
  return changes.filter((c) => c.of !== key);
}
