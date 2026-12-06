import { z } from "zod";
import { SEASONS, SeasonRefSchema } from "./planDate";

/**
 * Photo points — `properties/<id>/photo-points.json`. A photo point is a
 * spot photographed again and again (EM 9335 p. 6, *Photo point
 * monitoring*: a stake where you stand, a landmark in frame). Its photos are
 * the photos whose sidecars list `point:<id>` in their places; this file
 * only holds the point's own details. Kept in the order the user arranges
 * them. See docs/photos.md.
 */
export const PhotoPointSchema = z.object({
  /** Stable, so photos can refer to the point. */
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().min(1),
  /** What marks the spot: the stake, the landmark kept in frame. */
  marker: z.string(),
  /** Which way the camera faces, in the user's words ("north, toward the big oak"). */
  facing: z.string(),
  zoneIds: z.array(z.string()),
  notes: z.string(),
  /**
   * The two photos shown side by side, when the user has chosen them;
   * `null` means the earliest and the latest.
   */
  compare: z.object({ from: z.string(), to: z.string() }).nullable(),
  /** Remind me to retake it each of these seasons (docs/reminders.md). Added in v0.12.0. */
  retakeEach: z.array(z.enum(SEASONS)).default([]),
  /** The last season its reminder was marked done. */
  reminderDone: SeasonRefSchema.nullable().default(null),
});
export type PhotoPoint = z.infer<typeof PhotoPointSchema>;

export const PhotoPointsSchema = z.object({
  schemaVersion: z.literal(1),
  points: z
    .array(PhotoPointSchema)
    .refine((points) => new Set(points.map((point) => point.id)).size === points.length, {
      message: "Photo point ids must be unique.",
    }),
  updatedAt: z.iso.datetime(),
});
export type PhotoPoints = z.infer<typeof PhotoPointsSchema>;

export function emptyPhotoPoints(): PhotoPoints {
  return { schemaVersion: 1, points: [], updatedAt: new Date().toISOString() };
}

export function newPhotoPoint(name: string, zoneIds: string[] = []): PhotoPoint {
  return { id: crypto.randomUUID(), name, marker: "", facing: "", zoneIds, notes: "", compare: null, retakeEach: [], reminderDone: null };
}
