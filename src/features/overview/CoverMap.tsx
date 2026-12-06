import { useEffect, useState } from "react";
import { Link } from "react-router";
import { renderPdfPage } from "@/lib/pdfMap";
import { isPdfMap, mapImageType, type MapEntry } from "@/lib/schema/maps";
import { mapImagePath } from "@/lib/schema/planPaths";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";

interface CoverMapProps {
  adapter: StorageAdapter;
  propertyId: string;
  map: MapEntry;
}

/** A picture of a map, the column's full width — a PDF shows its chosen page — linking to Map and zones. */
export function CoverMap({ adapter, propertyId, map }: CoverMapProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    void (async () => {
      const bytes = await adapter.readBinary(mapImagePath(propertyId, map.image));
      if (!bytes.ok || cancelled) return;
      const next = isPdfMap(map.image)
        ? (await renderPdfPage(bytes.value, map.page)).url
        : URL.createObjectURL(new Blob([bytes.value as BlobPart], { type: mapImageType(map.image) }));
      if (cancelled) {
        URL.revokeObjectURL(next);
        return;
      }
      made = next;
      setUrl(next);
    })().catch(() => {
      // An unreadable map just leaves the thumbnail out; Map and zones shows the error.
    });
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [adapter, propertyId, map.image, map.page]);

  if (!url) return null;
  return (
    <Link to="/map" className="block" aria-label="Open Map and zones">
      <img src={url} alt={map.caption || "Property map"} className="h-auto w-full rounded-md border border-border" />
    </Link>
  );
}
