import { Link } from "react-router";
import { photosAtAGlance } from "@/features/photos/photoList";
import { usePlanStore } from "@/stores/plan";

/**
 * The plan's photos at a glance (docs/photos.md, *Overview and sidebar*).
 * Photos never count toward a section being done — they're never finished.
 */
export function PhotosLine() {
  const points = usePlanStore((state) => state.photoPoints?.points.length) ?? 0;
  const photos = usePlanStore((state) => state.photos?.photos) ?? [];
  const line = photosAtAGlance(points, photos);
  return (
    <p className="text-sm text-muted-foreground">
      {line ? (
        <>
          <Link to="/photos" className="text-foreground underline underline-offset-2">
            Photos
          </Link>
          : {line}
        </>
      ) : (
        <>
          No photos yet —{" "}
          <Link to="/photos" className="text-foreground underline underline-offset-2">
            add a photo point
          </Link>{" "}
          where you'll come back to take the same photo again.
        </>
      )}
    </p>
  );
}
