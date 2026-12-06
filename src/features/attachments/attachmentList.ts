import { ATTACHMENT_CATEGORY_LABELS, type Attachment, type AttachmentCategory } from "@/lib/schema/attachment";
import type { Place } from "@/lib/schema/photo";
import { planDateSortKey } from "@/lib/schema/planDate";
import { matchesWords } from "@/lib/search";

/** What a search looks at (docs/margin-objects.md, settled answer 3): the details, then a PDF's text. */
function details(attachment: Attachment): string {
  return [
    attachment.title,
    ATTACHMENT_CATEGORY_LABELS[attachment.category],
    attachment.notes,
    attachment.originalName,
    attachment.file,
  ].join(" ");
}

export type AttachmentSort = "date" | "title";

/** Newest first by date (undated last), or by title A–Z. */
export function sortAttachments(attachments: Attachment[], by: AttachmentSort): Attachment[] {
  return [...attachments].sort((a, b) => {
    if (by === "title") return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    const keyA = a.date ? planDateSortKey(a.date) : "";
    const keyB = b.date ? planDateSortKey(b.date) : "";
    if (keyA !== keyB) return keyA < keyB ? 1 : -1;
    return a.addedAt < b.addedAt ? 1 : -1;
  });
}

/** The attachments matching every word searched — in their details or their text — and the category, if chosen. */
export function findAttachments(
  attachments: Attachment[],
  search: string,
  category: AttachmentCategory | null,
  by: AttachmentSort = "date",
): Attachment[] {
  return sortAttachments(attachments, by).filter(
    (a) => (category === null || a.category === category) && matchesWords(`${details(a)} ${a.text}`, search),
  );
}

/**
 * When a search matches only inside a PDF's text, the line it matched on —
 * "…nitrate 2.1 mg/L…" — to show why the file came up. `null` when the
 * details already match, or nothing does.
 */
export function matchingLine(attachment: Attachment, search: string): string | null {
  const words = search.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || matchesWords(details(attachment), search)) return null;
  const lines = attachment.text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const line = lines.find((l) => words.some((w) => matchesWords(l, w)));
  if (!line) return null;
  const word = words.find((w) => matchesWords(line, w))!;
  const at = Math.max(0, line.toLowerCase().indexOf(word.toLowerCase()));
  const start = Math.max(0, at - 40);
  const end = Math.min(line.length, at + word.length + 60);
  return `${start > 0 ? "…" : ""}${line.slice(start, end)}${end < line.length ? "…" : ""}`;
}

/** The attachments linked to a place, newest first. */
export function attachmentsAt(attachments: Attachment[], at: Place): Attachment[] {
  return sortAttachments(attachments.filter((a) => a.places.includes(at)), "date");
}

/** How the screen shows it: an image, a PDF, or anything else (opened in its own app). */
export function attachmentKind(attachment: Pick<Attachment, "type">): "image" | "pdf" | "other" {
  if (attachment.type === "application/pdf") return "pdf";
  // HEIC and TIFF show only where the webview can draw them; Safari's can.
  if (attachment.type.startsWith("image/")) return "image";
  return "other";
}
