import { useId, useState } from "react";
import type { Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { AddPhotosButton } from "./AddPhotosButton";
import { PhotoDialog } from "./PhotoDialog";
import { PhotoGrid } from "./PhotoGrid";
import { oldestFirst } from "./photoList";

interface SectionPhotosProps {
  adapter: StorageAdapter;
  /** The place these photos belong — `description`, `assessment:forests`, `zone:<id>`. */
  place: Place;
  /** Says what photos suit this section. */
  hint?: string;
  /** Smaller, with a quieter heading — for a zone's row. */
  compact?: boolean;
  /** 2 where the photos are a section of the page (a zone's page); 3, the default, inside one. */
  level?: 2 | 3;
  /** Only show the photos, with no *Add photos* (a field note not being edited). */
  readOnly?: boolean;
}

/**
 * The photos in one place in the plan, oldest first, and *Add photos*, which
 * adds new ones with this place ticked (docs/photos.md, *Simpler photos*).
 * Everything else is done by opening a photo: its date, caption, where it
 * belongs, deleting it. Saves as it goes — it has no save button of its own,
 * so it can sit inside a section's form.
 */
export function SectionPhotos({ adapter, place, hint, compact, readOnly, level = 3 }: SectionPhotosProps) {
  const Heading = level === 2 ? "h2" : "h3";
  const propertyId = usePlanStore((state) => state.propertyId);
  const library = usePlanStore((state) => state.photos);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);
  const notes = usePlanStore((state) => state.notes);
  const [openId, setOpenId] = useState<string | null>(null);
  const headingId = useId();

  if (!propertyId || !library || !photoPoints || !zones || !chosen || !actions || !notes) return null;

  const photos = oldestFirst(library.photos.filter((photo) => photo.places.includes(place)));
  if (readOnly && photos.length === 0) return null;
  const context = { points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div>
        <Heading id={headingId} className={compact ? "text-xs text-muted-foreground" : level === 2 ? "heading-2" : "heading-3"}>
          Photos
        </Heading>
        {(hint || !compact) && (
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            {hint && `${hint} `}
            {!compact && !readOnly && "Photos added here are on the Photos page too. Open one to change it or say where else it belongs."}
          </p>
        )}
      </div>
      {photos.length === 0 ? (
        !compact && <p className="text-sm text-muted-foreground">No photos here yet.</p>
      ) : (
        <PhotoGrid
          adapter={adapter}
          propertyId={propertyId}
          photos={photos}
          compact={compact}
          onOpen={(photo) => setOpenId(photo.id)}
        />
      )}
      {!readOnly && (
        <div className="flex flex-wrap items-start gap-2">
          <AddPhotosButton adapter={adapter} places={[place]} />
        </div>
      )}
      <PhotoDialog
        adapter={adapter}
        propertyId={propertyId}
        photos={photos}
        openId={openId}
        onOpenId={setOpenId}
        context={context}
      />
    </section>
  );
}
