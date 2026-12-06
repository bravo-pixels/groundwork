import { PlanDateSchema, type PlanDate } from "@/lib/schema/planDate";

/**
 * The day a JPEG says it was taken — EXIF `DateTimeOriginal`, else
 * `DateTimeDigitized`, else the file's `DateTime` — or `null` if it doesn't
 * say (a scanned print, a screenshot, a photo stripped of its EXIF). Fills in
 * a new photo's date; the user can change it. HEIC and PNG keep their EXIF
 * elsewhere and aren't read, so their date starts empty. See docs/photos.md.
 */
export function exifDate(bytes: Uint8Array): PlanDate | null {
  const tiff = exifTiff(bytes);
  if (!tiff) return null;
  try {
    return readDate(tiff);
  } catch {
    // A truncated or malformed EXIF block reads past its end; treat it as no date.
    return null;
  }
}

const TAG_DATE_TIME = 0x0132;
const TAG_EXIF_IFD = 0x8769;
const TAG_DATE_TIME_ORIGINAL = 0x9003;
const TAG_DATE_TIME_DIGITIZED = 0x9004;
const TYPE_ASCII = 2;
const TYPE_LONG = 4;

/** The TIFF block inside the JPEG's APP1 "Exif" segment, or `null` if there isn't one. */
function exifTiff(bytes: Uint8Array): DataView | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1]!;
    // Start of scan: the image data follows, and EXIF always comes before it.
    if (marker === 0xda) return null;
    const length = view.getUint16(offset + 2);
    const start = offset + 4;
    if (marker === 0xe1 && start + 6 <= bytes.length && ascii(bytes, start, 6) === "Exif\0\0") {
      const end = Math.min(offset + 2 + length, bytes.length);
      return new DataView(bytes.buffer, bytes.byteOffset + start + 6, end - start - 6);
    }
    offset += 2 + length;
  }
  return null;
}

function readDate(tiff: DataView): PlanDate | null {
  const order = ascii(new Uint8Array(tiff.buffer, tiff.byteOffset, 2), 0, 2);
  if (order !== "II" && order !== "MM") return null;
  const little = order === "II";
  const u16 = (at: number) => tiff.getUint16(at, little);
  const u32 = (at: number) => tiff.getUint32(at, little);
  if (u16(2) !== 42) return null;

  /** Each tag in the directory at `ifd`, by tag number: its type, count and value-or-offset position. */
  const entries = (ifd: number) => {
    const found = new Map<number, { type: number; count: number; at: number }>();
    const count = u16(ifd);
    for (let i = 0; i < count; i++) {
      const at = ifd + 2 + i * 12;
      found.set(u16(at), { type: u16(at + 2), count: u32(at + 4), at: at + 8 });
    }
    return found;
  };
  const text = (entry: { type: number; count: number; at: number } | undefined) => {
    if (!entry || entry.type !== TYPE_ASCII) return null;
    const at = entry.count > 4 ? u32(entry.at) : entry.at;
    return ascii(new Uint8Array(tiff.buffer, tiff.byteOffset, tiff.byteLength), at, Math.min(entry.count, 19));
  };

  const ifd0 = entries(u32(4));
  const exifPointer = ifd0.get(TAG_EXIF_IFD);
  const exif = exifPointer && exifPointer.type === TYPE_LONG ? entries(u32(exifPointer.at)) : new Map();
  const candidates = [exif.get(TAG_DATE_TIME_ORIGINAL), exif.get(TAG_DATE_TIME_DIGITIZED), ifd0.get(TAG_DATE_TIME)];
  for (const candidate of candidates) {
    const date = parseExifDate(text(candidate));
    if (date) return date;
  }
  return null;
}

/** "2026:10:14 09:30:00" → October 14, 2026. Cameras with no clock set write zeros or blanks. */
function parseExifDate(value: string | null): PlanDate | null {
  const match = value?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  if (!match) return null;
  const parsed = PlanDateSchema.safeParse({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
  return parsed.success ? parsed.data : null;
}

function ascii(bytes: Uint8Array, from: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(from, from + length));
}
