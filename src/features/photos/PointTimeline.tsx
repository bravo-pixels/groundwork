import { useState } from "react";
import type { Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { BeforeAfterButtons } from "./BeforeAfterButtons";
import { PhotoGrid } from "./PhotoGrid";
import { choosePair, timeLabel, timelineStart, type ComparedPair } from "./photoList";

interface PointTimelineProps {
  adapter: StorageAdapter;
  propertyId: string;
  point: PhotoPoint;
  /** The point's photos, in timeline order. */
  photos: Photo[];
  pair: ComparedPair;
  onOpen: (photo: Photo) => void;
}

/**
 * Every photo at a point in date order, each with how long after the first
 * it was taken and the buttons that choose the compared pair (docs/photos.md,
 * *Photo point timelines*). Undated photos wait at the end. Saves as it goes.
 * Anything else about a photo is changed by opening it (*Simpler photos*).
 */
export function PointTimeline({ adapter, propertyId, point, photos, pair, onOpen }: PointTimelineProps) {
  const savePhotoPoints = usePlanStore((state) => state.savePhotoPoints);
  const [error, setError] = useState<string | null>(null);
  const start = timelineStart(photos);
  const dated = photos.filter((photo) => photo.takenOn);
  const undated = photos.filter((photo) => !photo.takenOn);

  /** Saves the pair; resolves to what went wrong, or `null`. */
  async function saveCompare(compare: PhotoPoint["compare"]): Promise<string | null> {
    const points = usePlanStore.getState().photoPoints?.points ?? [];
    const changed = points.map((existing) => (existing.id === point.id ? { ...existing, compare } : existing));
    if (await savePhotoPoints(adapter, changed)) return null;
    return `${usePlanStore.getState().saves.photoPoints.error?.message ?? "Couldn't save the before and after."} Try again.`;
  }

  async function choose(side: "from" | "to", photo: Photo) {
    if (pair[side]?.id === photo.id) return;
    const compare = choosePair(pair, side, photo.id);
    if (compare) setError(await saveCompare(compare));
  }

  const grid = (shown: Photo[]) => (
    <PhotoGrid
      adapter={adapter}
      propertyId={propertyId}
      photos={shown}
      onOpen={onOpen}
      label={(photo) => timeLabel(photo, start)}
      footer={(photo) => (
        <BeforeAfterButtons
          photo={photo}
          shownAs={pair.from?.id === photo.id ? "before" : pair.to?.id === photo.id ? "after" : null}
          afterDisabled={photos.length < 2}
          onChoose={(side) => void choose(side === "before" ? "from" : "to", photo)}
        />
      )}
    />
  );

  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {dated.length > 0 && grid(dated)}
      {undated.length > 0 && (
        <section aria-labelledby="needs-date-heading" className="flex flex-col gap-3">
          <div>
            <h3 id="needs-date-heading" className="heading-3">
              Needs a date
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">Open a photo and choose Edit photo details to say when it was taken.</p>
          </div>
          {grid(undated)}
        </section>
      )}
    </>
  );
}
