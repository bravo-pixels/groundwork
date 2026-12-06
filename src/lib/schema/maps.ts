import { z } from "zod";

/**
 * The property's maps — template p. 3, "Insert aerial photo or map." Students
 * often gather several (an aerial photo, a soils map, a survey, the same view
 * with different overlays), so a property has a list of them, in the order
 * the user arranges. A map is a PNG or JPEG image, or a PDF (county and
 * survey maps often come as PDFs) showing a chosen page. Each is a plain
 * file in `properties/<id>/maps/`, stored exactly as it came,
 * never embedded in JSON; `properties/<id>/maps.json` lists them with their
 * captions (see docs/plan-template-mapping.md).
 */

/** The file types a map can be, by file extension. */
export const MAP_IMAGE_TYPES = { png: "image/png", jpg: "image/jpeg", pdf: "application/pdf" } as const;
export type MapImageExtension = keyof typeof MAP_IMAGE_TYPES;

export const MapEntrySchema = z.object({
  /** Stable across caption edits and image replacements. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  /**
   * The image's file name in `maps/`, e.g. `<uuid>.png`. Each new image gets
   * a new name, so replacing a map's image never overwrites the file still in
   * use. Never a path.
   */
  image: z.string().regex(/^[a-z0-9-]+\.(png|jpg|pdf)$/),
  caption: z.string(),
  /** For a PDF map, which page (1-based) it shows. Always 1 for an image. */
  page: z.number().int().positive().default(1),
});
export type MapEntry = z.infer<typeof MapEntrySchema>;

export const MapsSchema = z.object({
  schemaVersion: z.literal(1),
  maps: z
    .array(MapEntrySchema)
    .refine((maps) => new Set(maps.map((map) => map.id)).size === maps.length, {
      message: "Map ids must be unique.",
    }),
  updatedAt: z.iso.datetime(),
});
export type Maps = z.infer<typeof MapsSchema>;

export function emptyMaps(): Maps {
  return { schemaVersion: 1, maps: [], updatedAt: new Date().toISOString() };
}

/**
 * The extension that suits these bytes, judged by their content rather than
 * the name the file came with — or `null` if they're not PNG, JPEG or PDF.
 */
export function mapImageExtension(bytes: Uint8Array): MapImageExtension | null {
  const startsWith = (signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith([0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // "%PDF-"
  return null;
}

/** The MIME type of a stored map file, from its file name. */
export function mapImageType(fileName: string): string {
  const extension = fileName.slice(fileName.lastIndexOf(".") + 1) as MapImageExtension;
  return MAP_IMAGE_TYPES[extension] ?? MAP_IMAGE_TYPES.jpg;
}

export function isPdfMap(fileName: string): boolean {
  return fileName.endsWith(".pdf");
}
