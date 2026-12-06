import type { Photo } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { cn } from "@/lib/utils";
import { PhotoImage } from "./PhotoImage";
import { photoAlt, photoDateLabel } from "./photoList";
import { PhotoRows } from "./PhotoRows";

interface PrintedPhotoProps {
  adapter: StorageAdapter;
  propertyId: string;
  photo: Photo;
  /** Taller for the compared pair; the rest are smaller. */
  large?: boolean;
  /** How long after a point's first photo it was taken. */
  timeLabel?: string | null;
}

/**
 * One photo on paper with its date and caption, kept together on a sheet.
 * Read straight away, not when scrolled near — every photo has to be there
 * when the print dialog opens.
 */
export function PrintedPhoto({ adapter, propertyId, photo, large, timeLabel }: PrintedPhotoProps) {
  return (
    <figure className="break-inside-avoid space-y-1">
      <PhotoImage
        adapter={adapter}
        propertyId={propertyId}
        file={photo.file}
        alt={photoAlt(photo)}
        eager
        className={cn("block h-auto w-auto max-w-full", large ? "max-h-[3in]" : "max-h-[2in]")}
      />
      <figcaption className="font-serif text-sm">
        <span className="block font-sans text-xs font-medium tabular-nums">{[photoDateLabel(photo), timeLabel].filter(Boolean).join(" · ")}</span>
        {photo.caption}
      </figcaption>
    </figure>
  );
}

interface PhotosPrintProps {
  adapter: StorageAdapter;
  propertyId: string;
  photos: Photo[];
  /** `null` for none — a field note's photos sit right under the note. */
  heading?: string | null;
}

/** A section's photos at the end of its printed pages, two to a row. Nothing at all when there are none. */
export function PhotosPrint({ adapter, propertyId, photos, heading = "Photos" }: PhotosPrintProps) {
  if (photos.length === 0) return null;
  return (
    <PhotoRows
      columns={2}
      heading={heading}
      items={photos.map((photo) => (
        <PrintedPhoto key={photo.id} adapter={adapter} propertyId={propertyId} photo={photo} />
      ))}
    />
  );
}
