import { useOutletContext } from "react-router";
import { AllPhotos } from "@/features/photos/AllPhotos";
import { PhotoPointsList } from "@/features/photos/PhotoPointsList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Photos and photo points (docs/photos.md). */
export function PhotosPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const propertyId = usePlanStore((state) => state.propertyId);
  const photos = usePlanStore((state) => state.photos);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);
  const notes = usePlanStore((state) => state.notes);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!propertyId || !photos || !photoPoints || !zones || !chosen || !actions || !notes) return null;

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="heading-1">Photos</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Photos show change that's hard to see day to day. Take one before a project, one after,
          and again from the same spot over the years.
        </p>
      </div>
      <PhotoPointsList adapter={adapter} propertyId={propertyId} photoPoints={photoPoints} photos={photos.photos} />
      <AllPhotos
        adapter={adapter}
        propertyId={propertyId}
        library={photos}
        context={{ points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes }}
      />
    </div>
  );
}
