import { useState } from "react";
import { Link } from "react-router";
import type { Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { PhotoCompare } from "./PhotoCompare";
import { PhotoDialog } from "./PhotoDialog";
import { PhotoGrid } from "./PhotoGrid";
import { comparePair, photosAtPoint, pointSummary, timeLabel, timelineStart, type PlaceContext } from "./photoList";

interface ZonePhotoPointProps {
  adapter: StorageAdapter;
  propertyId: string;
  point: PhotoPoint;
  /** Every photo in the plan. */
  photos: Photo[];
  context: PlaceContext;
}

/** One photo point on a zone's page: its before and after, and its whole timeline. Changed on the point's own page. */
export function ZonePhotoPoint({ adapter, propertyId, point, photos, context }: ZonePhotoPointProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const atPoint = photosAtPoint(photos, point.id);
  const start = timelineStart(atPoint);

  return (
    <article aria-labelledby={`zone-point-${point.id}`} className="flex flex-col gap-3">
      <div>
        <h3 id={`zone-point-${point.id}`} className="heading-3">
          <Link to={`/photos/${point.id}`} className="underline underline-offset-2">
            {point.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{pointSummary(atPoint)}</p>
      </div>
      {atPoint.length > 0 && (
        <>
          <PhotoCompare adapter={adapter} propertyId={propertyId} pair={comparePair(point, atPoint)} compact />
          <PhotoGrid
            adapter={adapter}
            propertyId={propertyId}
            photos={atPoint}
            compact
            label={(photo) => timeLabel(photo, start)}
            onOpen={(photo) => setOpenId(photo.id)}
          />
        </>
      )}
      <PhotoDialog
        adapter={adapter}
        propertyId={propertyId}
        photos={atPoint}
        openId={openId}
        onOpenId={setOpenId}
        context={context}
      />
    </article>
  );
}
