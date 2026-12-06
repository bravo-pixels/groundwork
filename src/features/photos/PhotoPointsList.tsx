import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Photo } from "@/lib/schema/photo";
import type { PhotoPoints } from "@/lib/schema/photoPoints";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { AddPhotoPointForm } from "./AddPhotoPointForm";
import { PhotoImage } from "./PhotoImage";
import { newestFirst, photoAlt, photosAtPoint, pointSummary, readNewPointRequest } from "./photoList";

interface PhotoPointsListProps {
  adapter: StorageAdapter;
  propertyId: string;
  photoPoints: PhotoPoints;
  photos: Photo[];
}

/** One card per photo point — its latest photo, how many and over which years — and adding a new point. */
export function PhotoPointsList({ adapter, propertyId, photoPoints, photos }: PhotoPointsListProps) {
  const savePhotoPoints = usePlanStore((state) => state.savePhotoPoints);
  const zones = usePlanStore((state) => state.zones?.zones);
  const actions = usePlanStore((state) => state.actions?.actions);
  const [params] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const request = useMemo(
    () => readNewPointRequest(params, (zones ?? []).map((zone) => zone.id), (actions ?? []).map((action) => action.id)),
    [params, zones, actions],
  );

  /** Moves a point one place earlier or later, saved straight away — there's no form to save. */
  async function move(from: number, to: number) {
    const points = [...photoPoints.points];
    setError(null);
    const [point] = points.splice(from, 1);
    points.splice(to, 0, point!);
    if (!(await savePhotoPoints(adapter, points))) {
      setError(`${usePlanStore.getState().saves.photoPoints.error?.message ?? "Couldn't move the photo point."} Try again.`);
    }
  }

  return (
    <section aria-labelledby="photo-points-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="photo-points-heading" className="heading-2">
          Photo points
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          A photo point is a spot you come back to, to take the same photo again. Mark it with a
          stake — capped rebar lasts — and keep something you'll recognize, like a big tree, in
          the frame.
        </p>
      </div>

      {photoPoints.points.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No photo points yet. Add one where you'll come back to take the same photo again.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-4">
          {photoPoints.points.map((point, i) => {
            const atPoint = photosAtPoint(photos, point.id);
            const latest = newestFirst(atPoint)[0];
            return (
              <li key={point.id}>
                <Link
                  to={`/photos/${point.id}`}
                  className="flex flex-col gap-1.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {latest ? (
                    <PhotoImage
                      adapter={adapter}
                      propertyId={propertyId}
                      file={latest.file}
                      alt={photoAlt(latest)}
                      className="aspect-[4/3] w-full rounded-md border border-border object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
                      No photos yet
                    </div>
                  )}
                  <span className="text-sm font-medium text-foreground">{point.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{pointSummary(atPoint)}</span>
                </Link>
                {photoPoints.points.length > 1 && (
                  <div className="mt-1 flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${point.name} earlier`}
                      disabled={i === 0}
                      onClick={() => void move(i, i - 1)}
                    >
                      <ArrowLeft aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${point.name} later`}
                      disabled={i === photoPoints.points.length - 1}
                      onClick={() => void move(i, i + 1)}
                    >
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <AddPhotoPointForm adapter={adapter} request={request} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
