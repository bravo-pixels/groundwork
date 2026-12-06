import { describe, expect, it } from "vitest";
import { photoExtension, photoFileName, PhotoSchema, photoSidecarName, photoType, place } from "./photo";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 16]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const heif = (brand: string) => new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode(`ftyp${brand}`), 0, 0, 0, 0]);

const PHOTO = {
  schemaVersion: 1,
  id: "3f2a9c1e-0000-4000-8000-000000000000",
  file: "1952 North gate 3f2a.jpg",
  takenOn: { year: 1952 },
  caption: "Looking north from the gate",
  places: ["point:north-gate", "description"],
  addedAt: "2026-10-26T18:00:00.000Z",
};

describe("photoExtension", () => {
  it("judges a file by what it is, not what it was called", () => {
    expect(photoExtension(JPEG)).toBe("jpg");
    expect(photoExtension(PNG)).toBe("png");
    expect(photoExtension(heif("heic"))).toBe("heic");
    expect(photoExtension(heif("mif1"))).toBe("heic");
  });

  it("refuses anything that isn't JPEG, PNG or HEIC", () => {
    expect(photoExtension(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(photoExtension(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    expect(photoExtension(heif("isom"))).toBeNull(); // an MP4 video
    expect(photoExtension(new Uint8Array())).toBeNull();
  });
});

describe("photoType and photoSidecarName", () => {
  it("map a stored file name to its MIME type and its sidecar", () => {
    expect(photoType("1952 North gate 3f2a.jpg")).toBe("image/jpeg");
    expect(photoType("x 3f2a.heic")).toBe("image/heic");
    expect(photoSidecarName("1952 North gate 3f2a.jpg")).toBe("1952 North gate 3f2a.json");
  });
});

describe("photoFileName", () => {
  const id = "3f2a9c1e-0000-4000-8000-000000000000";

  it("puts the date as known, the description and a short id", () => {
    expect(photoFileName(id, { year: 1952 }, "North gate", "jpg")).toBe("1952 North gate 3f2a.jpg");
    expect(photoFileName(id, { year: 1978, season: "summer" }, "Creek crossing", "heic")).toBe(
      "1978 summer Creek crossing 3f2a.heic",
    );
    expect(photoFileName(id, { year: 1978, month: 7 }, "Barn", "png")).toBe("1978-07 Barn 3f2a.png");
    expect(photoFileName(id, { year: 2026, month: 10, day: 4 }, "Forest edge", "jpg")).toBe(
      "2026-10-04 Forest edge 3f2a.jpg",
    );
  });

  it("leaves out what isn't known", () => {
    expect(photoFileName(id, null, "", "jpg")).toBe("3f2a.jpg");
    expect(photoFileName(id, { year: 2026 }, "  ", "jpg")).toBe("2026 3f2a.jpg");
  });

  it("keeps only characters every filesystem and sync service accepts", () => {
    expect(photoFileName(id, null, "Café / “old” barn: west side?", "jpg")).toBe("Cafe old barn west side 3f2a.jpg");
    expect(photoFileName(id, null, "--dash", "jpg")).toBe("dash 3f2a.jpg");
    expect(photoFileName(id, null, "- - x", "jpg")).toBe("x 3f2a.jpg");
  });

  it("cuts a long description short, between words", () => {
    expect(photoFileName(id, null, "Looking north from the gate toward the big oak and the far fence", "jpg")).toBe(
      "Looking north from the gate toward the 3f2a.jpg",
    );
    expect(photoFileName(id, null, "x".repeat(60), "jpg")).toBe(`${"x".repeat(40)} 3f2a.jpg`);
  });

  it("makes names the sidecar schema accepts", () => {
    const file = photoFileName(id, { year: 1952 }, "Ünïcode — ok", "jpg");
    expect(PhotoSchema.safeParse({ ...PHOTO, file }).success).toBe(true);
  });
});

describe("PhotoSchema", () => {
  it("accepts a placed, dated photo", () => {
    expect(PhotoSchema.safeParse(PHOTO).success).toBe(true);
  });

  it("accepts a photo not yet placed and not dated", () => {
    expect(PhotoSchema.safeParse({ ...PHOTO, places: [], takenOn: null }).success).toBe(true);
  });

  it("builds places in the shape the schema expects", () => {
    const places = [place.point("north-gate"), place.description, place.assessment("forests"), place.zone("zone-home")];
    expect(PhotoSchema.safeParse({ ...PHOTO, places }).success).toBe(true);
  });

  it("rejects a file name that is a path, or not a photo", () => {
    expect(PhotoSchema.safeParse({ ...PHOTO, file: "../property.json" }).success).toBe(false);
    expect(PhotoSchema.safeParse({ ...PHOTO, file: "sub/x 3f2a.jpg" }).success).toBe(false);
    expect(PhotoSchema.safeParse({ ...PHOTO, file: "x 3f2a.gif" }).success).toBe(false);
  });

  it("rejects a place listed twice or not shaped like a place", () => {
    expect(PhotoSchema.safeParse({ ...PHOTO, places: ["description", "description"] }).success).toBe(false);
    expect(PhotoSchema.safeParse({ ...PHOTO, places: ["Point: North gate"] }).success).toBe(false);
  });

  it("rejects an impossible date", () => {
    expect(PhotoSchema.safeParse({ ...PHOTO, takenOn: { year: 1952, month: 2, day: 30 } }).success).toBe(false);
  });
});
