import { z } from "zod";
import { PlanDateSchema, type PlanDate } from "./planDate";

/**
 * A photo — a file in `properties/<id>/photos/`, stored exactly as it came,
 * with a sidecar `.json` of the same name holding its date, caption and the
 * places in the plan it belongs (see docs/photos.md). One photo can belong
 * to several places: a photo point, a section, a zone, later an action.
 */

/** The file types a photo can be, by file extension. */
export const PHOTO_TYPES = { jpg: "image/jpeg", png: "image/png", heic: "image/heic" } as const;
export type PhotoExtension = keyof typeof PHOTO_TYPES;

/**
 * Where a photo belongs: `point:<id>`, `description`, `assessment:<guideline>`,
 * `zone:<id>`, with Priority actions `action:<id>`, and with field notes `note:<id>`. Checked only for
 * shape, so a new kind of place is an addition, not a migration.
 */
export const PlaceSchema = z.string().regex(/^[a-z]+(:[A-Za-z0-9_-]+)?$/, "Not a place in the plan.");
export type Place = z.infer<typeof PlaceSchema>;

export const place = {
  point: (id: string): Place => `point:${id}`,
  description: "description" as Place,
  assessment: (guideline: string): Place => `assessment:${guideline}`,
  zone: (id: string): Place => `zone:${id}`,
  action: (id: string): Place => `action:${id}`,
  note: (id: string): Place => `note:${id}`,
};

/** The longest a tag can be. */
export const TAG_LENGTH = 40;

/** The file's name in `photos/`: letters, digits, spaces and hyphens, then the type. Never a path. */
const PhotoFileSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9 -]*\.(jpg|png|heic)$/);

export const PhotoSchema = z.object({
  schemaVersion: z.literal(1),
  /** The photo's identity. The file name is only a label and never changes. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  file: PhotoFileSchema,
  /** As exactly as it's known: "1952" for an old print, the day for a camera photo; `null` if not known at all. */
  takenOn: PlanDateSchema.nullable(),
  caption: z.string(),
  /** Empty while the photo waits on the Photos page to be placed. */
  places: z.array(PlaceSchema).refine((places) => new Set(places).size === places.length, {
    message: "A photo is in each place once.",
  }),
  /**
   * Words the person files the photo under ("wildlife", "old prints"), as
   * typed. Matched ignoring capitals and accents. Added 2026-12 with an empty
   * default, so older sidecars load with none (docs/photos.md, *Tags*).
   */
  tags: z.array(z.string().trim().min(1).max(TAG_LENGTH)).default([]),
  addedAt: z.iso.datetime(),
});
export type Photo = z.infer<typeof PhotoSchema>;

/**
 * The extension that suits these bytes, judged by their content rather than
 * the name the file came with — or `null` if they're not JPEG, PNG or HEIC.
 */
export function photoExtension(bytes: Uint8Array): PhotoExtension | null {
  const startsWith = (signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (startsWith([0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // HEIF: an ISO media file ("ftyp" at byte 4) whose brand is one of HEIC's.
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(4, 8) === "ftyp" && HEIC_BRANDS.has(ascii(8, 12))) return "heic";
  return null;
}

const HEIC_BRANDS = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"]);

/** The MIME type of a stored photo, from its file name. */
export function photoType(fileName: string): string {
  const extension = fileName.slice(fileName.lastIndexOf(".") + 1) as PhotoExtension;
  return PHOTO_TYPES[extension] ?? PHOTO_TYPES.jpg;
}

/** The sidecar beside a photo file: the same name, ending `.json`. */
export function photoSidecarName(fileName: string): string {
  return `${fileName.slice(0, fileName.lastIndexOf("."))}.json`;
}

const DESCRIPTION_LENGTH = 40;

/**
 * A readable file name for a new photo, per EM 9335's tip to file photos
 * "with descriptive name and date": the date as known, a description (the
 * photo point's name or the caption), and the first four characters of the
 * id so names never collide — "1952 North gate 3f2a.jpg". Made once, when
 * the photo is added; never renamed (renames under sync software invite
 * duplicates).
 */
export function photoFileName(id: string, takenOn: PlanDate | null, description: string, extension: PhotoExtension): string {
  const words = description
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 -]+/g, " ")
    .replace(/^[\s-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  const parts = [takenOn && fileDate(takenOn), shorten(words), id.replace(/-/g, "").slice(0, 4)].filter(Boolean);
  return `${parts.join(" ")}.${extension}`;
}

/** At most `DESCRIPTION_LENGTH` characters, cut between words where there is a space to cut at. */
export function shorten(words: string): string {
  if (words.length <= DESCRIPTION_LENGTH) return words;
  const cut = words.slice(0, DESCRIPTION_LENGTH + 1);
  const space = cut.lastIndexOf(" ");
  return (space > 0 ? cut.slice(0, space) : cut.slice(0, DESCRIPTION_LENGTH)).trim();
}

/** "1952", "1978 summer", "1978-07", "2026-10-14" — sorts by date in Finder. */
export function fileDate(date: PlanDate): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  if (date.season) return `${date.year} ${date.season}`;
  if (date.month === undefined) return String(date.year);
  if (date.day === undefined) return `${date.year}-${pad(date.month)}`;
  return `${date.year}-${pad(date.month)}-${pad(date.day)}`;
}
