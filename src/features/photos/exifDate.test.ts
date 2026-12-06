import { describe, expect, it } from "vitest";
import { exifDate } from "./exifDate";

type Tags = { original?: string; digitized?: string; dateTime?: string };

/**
 * A minimal JPEG: SOI, an APP0 segment (as cameras write), an APP1 "Exif"
 * segment whose TIFF has IFD0 (DateTime, pointer to the Exif IFD) and an Exif
 * IFD (DateTimeOriginal, DateTimeDigitized), then the start of scan.
 */
function jpeg(tags: Tags, little = true): Uint8Array {
  const tiff: number[] = [];
  const u16 = (n: number) => (little ? [n & 0xff, n >> 8] : [n >> 8, n & 0xff]);
  const u32 = (n: number) => (little ? [n, n >> 8, n >> 16, n >>> 24] : [n >>> 24, n >> 16, n >> 8, n]).map((b) => b & 0xff);
  const text = (s: string) => [...new TextEncoder().encode(s), 0];

  const ifd0Tags: [number, string][] = tags.dateTime ? [[0x0132, tags.dateTime]] : [];
  const exifTags: [number, string][] = [];
  if (tags.original) exifTags.push([0x9003, tags.original]);
  if (tags.digitized) exifTags.push([0x9004, tags.digitized]);

  const ifd0Size = 2 + (ifd0Tags.length + 1) * 12 + 4;
  const exifSize = 2 + exifTags.length * 12 + 4;
  const ifd0At = 8;
  const exifAt = ifd0At + ifd0Size;
  let dataAt = exifAt + exifSize;
  const data: number[] = [];
  const entry = ([tag, value]: [number, string]) => {
    const bytes = text(value);
    const at = dataAt;
    dataAt += bytes.length;
    data.push(...bytes);
    return [...u16(tag), ...u16(2), ...u32(bytes.length), ...u32(at)];
  };

  tiff.push(...(little ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(ifd0At));
  tiff.push(...u16(ifd0Tags.length + 1), ...ifd0Tags.flatMap(entry), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(exifAt), ...u32(0));
  tiff.push(...u16(exifTags.length), ...exifTags.flatMap(entry), ...u32(0));
  tiff.push(...data);

  const app1 = [...new TextEncoder().encode("Exif\0\0"), ...tiff];
  const length = app1.length + 2;
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0, 16, ...new TextEncoder().encode("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0,
    0xff, 0xe1, length >> 8, length & 0xff, ...app1,
    0xff, 0xda, 0, 2,
  ]);
}

describe("exifDate", () => {
  it("reads the day the photo was taken", () => {
    expect(exifDate(jpeg({ original: "2026:10:14 09:30:00" }))).toEqual({ year: 2026, month: 10, day: 14 });
  });

  it("reads big-endian EXIF too, as some cameras write it", () => {
    expect(exifDate(jpeg({ original: "2019:06:01 12:00:00" }, false))).toEqual({ year: 2019, month: 6, day: 1 });
  });

  it("prefers when it was taken over when it was scanned or edited", () => {
    const bytes = jpeg({ original: "1998:07:04 10:00:00", digitized: "2024:01:02 10:00:00", dateTime: "2025:03:03 10:00:00" });
    expect(exifDate(bytes)).toEqual({ year: 1998, month: 7, day: 4 });
  });

  it("falls back to the digitized date, then the file's date", () => {
    expect(exifDate(jpeg({ digitized: "2024:01:02 10:00:00", dateTime: "2025:03:03 10:00:00" }))).toEqual({
      year: 2024,
      month: 1,
      day: 2,
    });
    expect(exifDate(jpeg({ dateTime: "2025:03:03 10:00:00" }))).toEqual({ year: 2025, month: 3, day: 3 });
  });

  it("skips a date from a camera whose clock was never set", () => {
    expect(exifDate(jpeg({ original: "0000:00:00 00:00:00", dateTime: "2025:03:03 10:00:00" }))).toEqual({
      year: 2025,
      month: 3,
      day: 3,
    });
    expect(exifDate(jpeg({ original: "    :  :     :  :  " }))).toBeNull();
  });

  it("is null when there's no EXIF date to read", () => {
    expect(exifDate(jpeg({}))).toBeNull();
    expect(exifDate(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBeNull();
    expect(exifDate(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(exifDate(new Uint8Array())).toBeNull();
  });

  it("is null, not an error, for a cut-off file", () => {
    const whole = jpeg({ original: "2026:10:14 09:30:00" });
    for (const length of [10, 30, 60, 90]) expect(() => exifDate(whole.slice(0, length))).not.toThrow();
  });
});
