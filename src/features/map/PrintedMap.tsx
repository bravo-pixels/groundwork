import { mapImageType, type MapEntry } from "@/lib/schema/maps";
import { mapImagePath } from "@/lib/schema/planPaths";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { useFilePicture } from "@/lib/useFilePicture";

/**
 * One map, full width, with its caption. Its height is capped so the map and
 * caption always fit on one sheet together — a tall map is never pushed onto
 * a sheet of its own, away from what it belongs with (docs/printing.md,
 * "Spike") — and so the first map leaves room under it for a short zones
 * table, as on the template's p. 3.
 */
export function PrintedMap({ adapter, propertyId, map }: { adapter: StorageAdapter; propertyId: string; map: MapEntry }) {
  const { picture } = useFilePicture(adapter, mapImagePath(propertyId, map.image), {
    type: mapImageType(map.image),
    page: map.page,
  });
  const alt = map.caption ? `Map: ${map.caption}` : "Property map";
  return (
    <figure className="break-inside-avoid">
      {picture.status === "ready" ? (
        <img src={picture.url} alt={alt} className="mx-auto max-h-[5in] w-auto max-w-full object-contain" />
      ) : (
        <p className="flex h-40 items-center justify-center border border-dashed border-foreground/40 font-sans text-sm text-muted-foreground">
          {picture.status === "waiting" ? "Loading map…" : `Couldn't show this map: ${picture.message}`}
        </p>
      )}
      {map.caption && <figcaption className="mt-2 font-serif text-sm">{map.caption}</figcaption>}
    </figure>
  );
}
