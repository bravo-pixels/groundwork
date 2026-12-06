import { z } from "zod";
import { fileDate, PlaceSchema, shorten } from "./photo";
import { PlanDateSchema, type PlanDate } from "./planDate";

/**
 * Attachments (docs/margin-objects.md): files kept with the plan — a deed, a
 * survey, a permit, a soil test. Each is a file in the property's
 * `attachments/` folder, copied in when added and never renamed, with a
 * sidecar `.json` of the same name holding its details. Like photos, they
 * join the plan through `places`.
 */

export const ATTACHMENT_CATEGORIES = [
  "legal",
  "maps",
  "permits",
  "reports",
  "receipts",
  "correspondence",
  "other",
] as const;
export type AttachmentCategory = (typeof ATTACHMENT_CATEGORIES)[number];

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  legal: "Deeds and legal",
  maps: "Maps and surveys",
  permits: "Permits and agreements",
  reports: "Reports and tests",
  receipts: "Receipts and records",
  correspondence: "Correspondence",
  other: "Other",
};

/** The files accepted, by extension, with the type each is stored as. */
export const ATTACHMENT_TYPES = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  heic: "image/heic",
  gif: "image/gif",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  rtf: "application/rtf",
  txt: "text/plain",
  csv: "text/csv",
  md: "text/markdown",
} as const;
export type AttachmentExtension = keyof typeof ATTACHMENT_TYPES;

const EXTENSIONS = Object.keys(ATTACHMENT_TYPES).join("|");
/** The file's name in `attachments/`: letters, digits, spaces and hyphens, then an accepted type. Never a path. */
const AttachmentFileSchema = z.string().regex(new RegExp(`^[A-Za-z0-9][A-Za-z0-9 -]*\\.(${EXTENSIONS})$`));

export const AttachmentSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/),
  file: AttachmentFileSchema,
  title: z.string().min(1),
  category: z.enum(ATTACHMENT_CATEGORIES),
  /** The document's own date, as exactly as it's known. */
  date: PlanDateSchema.nullable(),
  /** Plain text. */
  notes: z.string(),
  /** Where it belongs in the plan — the photo places vocabulary. */
  places: z.array(PlaceSchema),
  /** The name it came with, before it was copied in. */
  originalName: z.string(),
  /** Bytes. */
  size: z.number().int().nonnegative(),
  type: z.string(),
  /** A PDF's text, read once when added, for search; "" for other files and scans. */
  text: z.string(),
  addedAt: z.iso.datetime(),
});
export type Attachment = z.infer<typeof AttachmentSchema>;

/** The accepted extension of a file name ("Lab Results.PDF" → "pdf"), or `null` if it isn't one Groundwork keeps. */
export function attachmentExtension(fileName: string): AttachmentExtension | null {
  const dot = fileName.lastIndexOf(".");
  if (dot < 0) return null;
  const extension = fileName.slice(dot + 1).toLowerCase();
  return extension in ATTACHMENT_TYPES ? (extension as AttachmentExtension) : null;
}

/** Whether the bytes are a PDF, whatever the name says. */
export function isPdf(bytes: Uint8Array): boolean {
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
}

/** The sidecar beside an attachment: the same name, ending `.json`. */
export function attachmentSidecarName(fileName: string): string {
  return `${fileName.slice(0, fileName.lastIndexOf("."))}.json`;
}

/**
 * A readable file name for a new attachment, like a photo's (Decision A3):
 * its date as known, its title, and four characters of its id —
 * "2026-09-12 Well water test a1b2.pdf". Made once; never renamed.
 */
export function attachmentFileName(id: string, date: PlanDate | null, title: string, extension: AttachmentExtension): string {
  const words = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 -]+/g, " ")
    .replace(/^[\s-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  const parts = [date && fileDate(date), shorten(words), id.replace(/-/g, "").slice(0, 4)].filter(Boolean);
  return `${parts.join(" ")}.${extension === "jpeg" ? "jpg" : extension === "tif" ? "tiff" : extension}`;
}

/** "a deed.pdf" → "a deed": a title from the name a file came with. */
export function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]*$/, "").replace(/[_]+/g, " ").trim();
  return base || "Untitled";
}

/** "184 KB", "2.3 MB". */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Over this, adding a file asks first (Decision A5). */
export const LARGE_FILE_BYTES = 50 * 1024 * 1024;
