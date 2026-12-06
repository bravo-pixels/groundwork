import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { AddPhotosButton } from "@/features/photos/AddPhotosButton";
import { ChoosePhotosButton } from "@/features/photos/ChoosePhotosButton";
import { PhotoCompare } from "@/features/photos/PhotoCompare";
import { PhotoDialog } from "@/features/photos/PhotoDialog";
import { PhotoPointDetails } from "@/features/photos/PhotoPointDetails";
import { PointTimeline } from "@/features/photos/PointTimeline";
import { comparePair, photosAtPoint } from "@/features/photos/photoList";
import { zonePath } from "@/features/map/zoneLinks";
import { place } from "@/lib/schema/photo";
import { NotesHere } from "@/features/notes/NotesHere";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** One photo point: two of its photos side by side, all of them as a timeline, and its details (docs/photos.md). */
export function PhotoPointPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const { pointId } = useParams();
  const propertyId = usePlanStore((state) => state.propertyId);
  const photos = usePlanStore((state) => state.photos);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);
  const notes = usePlanStore((state) => state.notes);
  const [openId, setOpenId] = useState<string | null>(null);

  if (!propertyId || !photos || !photoPoints || !zones || !chosen || !actions || !notes) return null;

  const point = photoPoints.points.find((candidate) => candidate.id === pointId);
  if (!point) {
    return (
      <p className="text-sm text-muted-foreground">
        That photo point isn't in your plan.{" "}
        <Link to="/photos" className="underline underline-offset-2">
          See your photos
        </Link>
        .
      </p>
    );
  }

  const atPoint = photosAtPoint(photos.photos, point.id);
  const pair = comparePair(point, atPoint);
  const watching = actions.actions.filter((action) => action.monitoring.pointIds.includes(point.id));
  const looksOver = zones.zones.filter((zone) => point.zoneIds.includes(zone.id));
  const context = { points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes };

  return (
    <div className="flex flex-col gap-10">
      <div>
        <p className="text-sm">
          <Link to="/photos" className="text-muted-foreground underline underline-offset-2">
            Photos
          </Link>
        </p>
        <h1 className="mt-1 heading-1">{point.name}</h1>
        {looksOver.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Looks over{" "}
            {looksOver.map((zone, index) => (
              <span key={zone.id}>
                {index > 0 && "; "}
                <Link to={zonePath(zone.id)} className="text-foreground underline underline-offset-2">
                  {zone.name}
                </Link>
              </span>
            ))}
          </p>
        )}
        {watching.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Watches{" "}
            {watching.map((action, index) => (
              <span key={action.id}>
                {index > 0 && "; "}
                <Link to={`/actions/${action.id}`} className="text-foreground underline underline-offset-2">
                  {action.title}
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>

      <section aria-labelledby="compare-heading" className="flex flex-col gap-4">
        <h2 id="compare-heading" className="heading-2">
          Then and now
        </h2>
        {atPoint.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No photos at this point yet. Add the first one below, or choose one already in your plan.
          </p>
        ) : (
          <PhotoCompare adapter={adapter} propertyId={propertyId} pair={pair} />
        )}
      </section>

      <section aria-labelledby="point-photos-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="point-photos-heading" className="heading-2">
            Photos from this point
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Oldest first. Before and After choose the two shown large. Open a photo to change its date or caption, or to
            take it off this point. Take repeat photos at the same time of year, with the same thing in the frame, so the
            change you see is your work and not the season.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <AddPhotosButton adapter={adapter} places={[place.point(point.id)]} />
          <ChoosePhotosButton
            adapter={adapter}
            propertyId={propertyId}
            place={place.point(point.id)}
            placeName="this point"
            context={context}
          />
        </div>
        {atPoint.length > 0 && (
          <PointTimeline
            key={point.id}
            adapter={adapter}
            propertyId={propertyId}
            point={point}
            photos={atPoint}
            pair={pair}
            onOpen={(photo) => setOpenId(photo.id)}
          />
        )}
        <PhotoDialog
          adapter={adapter}
          propertyId={propertyId}
          photos={atPoint}
          openId={openId}
          onOpenId={setOpenId}
          context={context}
        />
      </section>

      <NotesHere at={place.point(point.id)} level={2} />

      <section aria-labelledby="point-details-heading" className="flex flex-col gap-4">
        <h2 id="point-details-heading" className="heading-2">
          Finding this spot again
        </h2>
        <PhotoPointDetails
          key={point.id}
          adapter={adapter}
          point={point}
          photoPoints={photoPoints}
          zones={zones.zones}
          photoCount={atPoint.length}
        />
      </section>
    </div>
  );
}
