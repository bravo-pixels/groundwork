import { describe, expect, it } from "vitest";
import { emptyMaps, mapImageExtension, mapImageType, MapsSchema } from "./maps";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
const PDF = new TextEncoder().encode("%PDF-1.7\n%âãÏÓ");
const ENTRY = { id: "a1b2", image: "a1b2.png", caption: "2025 aerial" };

describe("mapImageExtension", () => {
  it("judges a file by what it is, not what it was called", () => {
    expect(mapImageExtension(PNG)).toBe("png");
    expect(mapImageExtension(JPEG)).toBe("jpg");
    expect(mapImageExtension(PDF)).toBe("pdf");
  });

  it("refuses anything that isn't PNG, JPEG or PDF", () => {
    expect(mapImageExtension(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(mapImageExtension(new TextEncoder().encode("%PD"))).toBeNull();
    expect(mapImageExtension(new Uint8Array())).toBeNull();
  });
});

describe("mapImageType", () => {
  it("maps a stored file name to its MIME type", () => {
    expect(mapImageType("a1b2.png")).toBe("image/png");
    expect(mapImageType("a1b2.jpg")).toBe("image/jpeg");
    expect(mapImageType("a1b2.pdf")).toBe("application/pdf");
  });
});

describe("MapsSchema", () => {
  it("accepts several maps, each with its own caption", () => {
    const result = MapsSchema.safeParse({
      ...emptyMaps(),
      maps: [
        ENTRY,
        { id: "c3d4", image: "c3d4.jpg", caption: "Soils overlay" },
        { id: "e5f6", image: "e5f6.pdf", caption: "County plat, page 2", page: 2 },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("defaults a map's page to 1", () => {
    const result = MapsSchema.safeParse({ ...emptyMaps(), maps: [ENTRY] });
    expect(result.success && result.data.maps[0]?.page).toBe(1);
  });

  it("rejects a page number below 1", () => {
    expect(MapsSchema.safeParse({ ...emptyMaps(), maps: [{ ...ENTRY, page: 0 }] }).success).toBe(false);
  });

  it("has a valid empty state", () => {
    expect(MapsSchema.safeParse(emptyMaps()).success).toBe(true);
  });

  it("rejects an image name that could point anywhere but the maps folder", () => {
    for (const image of ["../photos/x.jpg", "maps/a1b2.png", "a1b2.gif", "a1b2.pdf.exe", "/etc/passwd"]) {
      expect(MapsSchema.safeParse({ ...emptyMaps(), maps: [{ ...ENTRY, image }] }).success).toBe(false);
    }
  });

  it("rejects two maps with the same id", () => {
    expect(MapsSchema.safeParse({ ...emptyMaps(), maps: [ENTRY, ENTRY] }).success).toBe(false);
  });
});
