import { useRef, type ReactNode } from "react";
import type { Photo } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { PhotoImage } from "./PhotoImage";
import { photoAlt, photoDateLabel, placeInfo, type PlaceContext } from "./photoList";

interface PhotoGridProps {
  adapter: StorageAdapter;
  propertyId: string;
  photos: Photo[];
  /** Show each photo's places under it — on the Photos page, not inside a section. */
  context?: PlaceContext;
  onOpen: (photo: Photo) => void;
  /** A line under each photo's date — how long after the first it was taken. */
  label?: (photo: Photo) => string | null;
  /** Smaller squares, for a photo strip inside a row (a zone). */
  compact?: boolean;
  /** More controls under each photo — a photo point's Before / After buttons. */
  footer?: (photo: Photo) => ReactNode;
  /** While selecting on the Photos page: each photo is a tick box instead of opening. */
  selection?: PhotoSelection;
}

export interface PhotoSelection {
  isSelected: (photo: Photo) => boolean;
  /** `range`: Shift was held, to tick every photo from the last one ticked. */
  onToggle: (photo: Photo, range: boolean) => void;
}

/** Photos as small squares with their dates and captions; each opens larger. */
export function PhotoGrid({ adapter, propertyId, photos, context, onOpen, label, compact, footer, selection }: PhotoGridProps) {
  const shift = useRef(false);
  return (
    <ul
      className={
        compact
          ? "grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3"
          : "grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4"
      }
    >
      {photos.map((photo) => {
        const places = context
          ? photo.places.map((place) => placeInfo(place, context)?.label).filter(Boolean)
          : [];
        return (
          <li key={photo.id}>
            {selection ? (
              <label
                // Shift is read here, before the tick box changes: a click on the picture reaches the box as a new click.
                onClickCapture={(event) => {
                  shift.current = event.shiftKey;
                }}
                className={
                  "relative flex w-full cursor-pointer flex-col gap-1.5 rounded-md text-left " +
                  (selection.isSelected(photo) ? "outline-2 outline-offset-2 outline-foreground" : "")
                }
              >
                <input
                  type="checkbox"
                  aria-label={`Select: ${photoAlt(photo)}`}
                  className="absolute top-2 left-2 z-10 size-5 accent-primary"
                  checked={selection.isSelected(photo)}
                  onChange={() => {
                    selection.onToggle(photo, shift.current);
                    shift.current = false;
                  }}
                />
                {tile(photo, places)}
              </label>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(photo)}
                className="flex w-full flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {tile(photo, places)}
              </button>
            )}
            {footer?.(photo)}
          </li>
        );
      })}
    </ul>
  );

  function tile(photo: Photo, places: (string | undefined)[]) {
    return (
      <>
        <PhotoImage
          adapter={adapter}
          propertyId={propertyId}
          file={photo.file}
          alt={photoAlt(photo)}
          className="aspect-square w-full rounded-md border border-border object-cover"
        />
        <span className="text-xs text-muted-foreground tabular-nums">{photoDateLabel(photo)}</span>
        {label?.(photo) && <span className="-mt-1 text-xs font-medium text-foreground tabular-nums">{label(photo)}</span>}
        {photo.caption && <span className="line-clamp-2 text-sm text-foreground">{photo.caption}</span>}
        {context && (
          <span className="text-xs text-muted-foreground">
            {places.length > 0 ? places.join(" · ") : "Not placed in your plan yet"}
          </span>
        )}
        {context && photo.tags.length > 0 && (
          <span className="text-xs text-muted-foreground">
            <span className="sr-only">Tags: </span>
            {photo.tags.join(", ")}
          </span>
        )}
      </>
    );
  }
}
