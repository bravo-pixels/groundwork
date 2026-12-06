import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { cn } from "@/lib/utils";
import { PhotoImage } from "./PhotoImage";
import { photoAlt, photoDateLabel, type ComparedPair } from "./photoList";

interface PhotoCompareProps {
  adapter: StorageAdapter;
  propertyId: string;
  pair: ComparedPair;
  /** Smaller, without captions — a zone's page. */
  compact?: boolean;
}

/**
 * A point's Before and After side by side, the same height, each with its
 * date. Stacks on a narrow window. No slider or animation
 * (docs/design-notes.md). They're chosen in the timeline below.
 */
export function PhotoCompare({ adapter, propertyId, pair, compact }: PhotoCompareProps) {
  const height = compact ? "h-48" : "h-72";
  const side = (photo: ComparedPair["from"], label: string, missing: string) => (
    <figure className="flex flex-col gap-2">
      {photo ? (
        <PhotoImage
          adapter={adapter}
          propertyId={propertyId}
          file={photo.file}
          alt={photoAlt(photo)}
          eager={!compact}
          className={cn("w-full rounded-md border border-border bg-muted object-contain", height)}
        />
      ) : (
        <div
          className={cn(
            "flex items-center justify-center rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground",
            height,
          )}
        >
          {missing}
        </div>
      )}
      <figcaption className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-foreground">
          {label}
          {photo && <span className="font-normal text-muted-foreground tabular-nums"> · {photoDateLabel(photo)}</span>}
        </span>
        {!compact && photo?.caption && <span className="text-muted-foreground">{photo.caption}</span>}
      </figcaption>
    </figure>
  );

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {side(pair.from, "Before", "No photo yet.")}
      {side(pair.to, "After", "Add a second photo to see the two side by side.")}
    </div>
  );
}
