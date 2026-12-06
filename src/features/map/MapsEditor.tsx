import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  mapImageExtension,
  mapImageType,
  type MapImageExtension,
  type Maps,
} from "@/lib/schema/maps";
import { mapImagePath } from "@/lib/schema/planPaths";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { useFilePicture } from "@/lib/useFilePicture";

/** A newly chosen file, held in memory until saved. `key` tells one choice from the next. */
interface PendingFile {
  key: string;
  bytes: Uint8Array;
  extension: MapImageExtension;
}

/** A map as it stands on screen: its saved file (if any), and a new one chosen but not saved yet. */
interface MapItem {
  id: string;
  caption: string;
  /** For a PDF, which page it shows. */
  page: number;
  /** File name in `maps/` of the saved file; `null` for a map added since the last save. */
  savedImage: string | null;
  pending: PendingFile | null;
}

function toItems(maps: Maps): MapItem[] {
  return maps.maps.map((map) => ({
    id: map.id,
    caption: map.caption,
    page: map.page,
    savedImage: map.image,
    pending: null,
  }));
}

function sameAsSaved(items: MapItem[], saved: Maps): boolean {
  return (
    items.length === saved.maps.length &&
    items.every((item, i) => {
      const map = saved.maps[i];
      return !item.pending && map?.id === item.id && map.caption === item.caption && map.page === item.page;
    })
  );
}

interface MapsEditorProps {
  adapter: StorageAdapter;
  propertyId: string;
  propertyName: string;
  /** The saved maps — read once. Only render this once they have loaded. */
  initialMaps: Maps;
}

/**
 * The property's maps (template p. 3): any number of maps — an aerial photo,
 * a soils map, the same view with different overlays, a county PDF — each
 * with its own caption, in an order the user chooses. Files are picked with
 * the webview's own file chooser (so no filesystem access outside the plan
 * folder is needed) and copied into the property's `maps/` folder on save.
 */
export function MapsEditor({ adapter, propertyId, propertyName, initialMaps }: MapsEditorProps) {
  const saveMaps = usePlanStore((state) => state.saveMaps);
  const saveStatus = usePlanStore((state) => state.saves.maps.status);
  const saveError = usePlanStore((state) => state.saves.maps.error);
  const savedMaps = usePlanStore((state) => state.maps) ?? initialMaps;

  const [items, setItems] = useState<MapItem[]>(() => toItems(initialMaps));
  const [pickError, setPickError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  /** Which map a chosen file replaces; `null` means the files are new maps. */
  const replacing = useRef<string | null>(null);
  const focusCaptionOf = useRef<string | null>(null);

  useEffect(() => {
    if (!focusCaptionOf.current) return;
    document.getElementById(`map-${focusCaptionOf.current}-caption`)?.focus();
    focusCaptionOf.current = null;
  }, [items]);

  const isDirty = !sameAsSaved(items, savedMaps);

  function choose(replaceId: string | null) {
    replacing.current = replaceId;
    fileInput.current?.click();
  }

  async function handleFiles(files: File[]) {
    setPickError(null);
    const chosen: PendingFile[] = [];
    const refused: string[] = [];
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const extension = mapImageExtension(bytes);
      if (extension) chosen.push({ key: crypto.randomUUID(), bytes, extension });
      else refused.push(file.name);
    }
    if (refused.length > 0) {
      setPickError(
        `${refused.join(", ")} ${refused.length === 1 ? "isn't" : "aren't"} a PNG, JPEG or PDF file.`,
      );
    }
    if (chosen.length === 0) return;

    const replaceId = replacing.current;
    if (replaceId) {
      setItems((current) =>
        current.map((item) => (item.id === replaceId ? { ...item, pending: chosen[0]!, page: 1 } : item)),
      );
      return;
    }
    const added = chosen.map((pending) => ({
      id: crypto.randomUUID(),
      caption: "",
      page: 1,
      savedImage: null,
      pending,
    }));
    focusCaptionOf.current = added[0]!.id;
    setItems((current) => [...current, ...added]);
  }

  function update(id: string, change: Partial<MapItem>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  function remove(id: string) {
    setItems((current) => current.filter((candidate) => candidate.id !== id));
  }

  function move(from: number, to: number) {
    setItems((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    const saved = await saveMaps(
      adapter,
      items.map((item) => ({
        id: item.id,
        caption: item.caption,
        image: item.pending?.bytes ?? "keep",
        page: item.page,
      })),
    );
    setIsSaving(false);
    const after = usePlanStore.getState().maps;
    if (saved && after) setItems(toItems(after));
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-4">
      <div>
        <h2 className="heading-2">Property maps</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          A recent aerial photo that shows your property lines works best — from Google Maps,
          Landmapper, or your county assessor. Add as many as are useful: different sources,
          overlays, or a soils or survey map. Images (PNG or JPEG) and PDFs both work. Mark
          your management zones on one if you can.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No maps yet. Add one when you have it.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {items.map((item, i) => (
            <MapCard
              key={item.id}
              adapter={adapter}
              propertyId={propertyId}
              item={item}
              label={`Map ${i + 1}`}
              alt={item.caption.trim() || `Map ${i + 1} of ${propertyName}`}
              isFirst={i === 0}
              isLast={i === items.length - 1}
              onCaption={(caption) => update(item.id, { caption })}
              onPage={(page) => update(item.id, { page })}
              onReplace={() => choose(item.id)}
              onRemove={() => remove(item.id)}
              onMoveUp={() => move(i, i - 1)}
              onMoveDown={() => move(i, i + 1)}
            />
          ))}
        </ol>
      )}

      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,application/pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void handleFiles(Array.from(event.target.files ?? []));
          event.target.value = ""; // so choosing the same file again still fires
        }}
      />
      <div>
        <Button type="button" variant="outline" onClick={() => choose(null)}>
          <ImagePlus aria-hidden="true" />
          {items.length === 0 ? "Add a map" : "Add another map"}
        </Button>
      </div>
      {pickError && (
        <p role="alert" className="text-sm text-destructive">
          {pickError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving maps…" : "Save maps"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your maps."
        />
      </div>
    </form>
  );
}

interface MapCardProps {
  adapter: StorageAdapter;
  propertyId: string;
  item: MapItem;
  /** "Map 2" — names this card's controls for screen readers. */
  label: string;
  alt: string;
  isFirst: boolean;
  isLast: boolean;
  onCaption: (caption: string) => void;
  onPage: (page: number) => void;
  onReplace: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function MapCard({
  adapter,
  propertyId,
  item,
  label,
  alt,
  isFirst,
  isLast,
  onCaption,
  onPage,
  onReplace,
  onRemove,
  onMoveUp,
  onMoveDown,
}: MapCardProps) {
  const preview = useMapPreview(adapter, propertyId, item);
  const shape = preview.key ? mapShapes.get(preview.key) : undefined;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-3" aria-label={label}>
      {preview.url ? (
        <img
          src={preview.url}
          alt={alt}
          className="max-h-[32rem] w-full rounded-md border border-border object-contain"
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            if (preview.key && naturalWidth > 0 && naturalHeight > 0) {
              mapShapes.set(preview.key, naturalWidth / naturalHeight);
            }
          }}
        />
      ) : shape && !preview.error ? (
        // Seen before: hold the map's own size, so Back lands where it left off.
        <div
          className="flex max-h-[32rem] w-full items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground"
          style={{ aspectRatio: shape }}
        >
          Loading map…
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          {preview.error ? `Couldn't show this map: ${preview.error}` : "Loading map…"}
        </div>
      )}
      {item.pending && <p className="text-xs text-muted-foreground">New file — not saved yet.</p>}

      {preview.pageCount !== null && preview.pageCount > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <Label htmlFor={`map-${item.id}-page`} className="font-normal">
            Show page
          </Label>
          <select
            id={`map-${item.id}-page`}
            className="h-8 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
            value={Math.min(item.page, preview.pageCount)}
            onChange={(event) => onPage(Number(event.target.value))}
          >
            {Array.from({ length: preview.pageCount }, (_, i) => i + 1).map((page) => (
              <option key={page} value={page}>
                {page}
              </option>
            ))}
          </select>
          <span className="text-muted-foreground">of {preview.pageCount}</span>
        </div>
      )}

      <div className="grid gap-1">
        <Label htmlFor={`map-${item.id}-caption`} className="text-xs text-muted-foreground">
          Caption
        </Label>
        <Textarea
          id={`map-${item.id}-caption`}
          rows={2}
          value={item.caption}
          onChange={(event) => onCaption(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <Button type="button" variant="ghost" size="sm" onClick={onReplace} aria-label={`Replace the file for ${label}`}>
          Replace file
        </Button>
        <span className="flex-1" />
        <Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} up`} disabled={isFirst} onClick={onMoveUp}>
          <ArrowUp aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} down`} disabled={isLast} onClick={onMoveDown}>
          <ArrowDown aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${label}`} onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

/**
 * Each map picture's width over height once it has been shown, by the key
 * `useMapPreview` gives it. The picture is read again from disk on every
 * visit; until it arrives, its card holds this shape, so the page below it
 * doesn't move after Back has restored where the page was scrolled.
 */
const mapShapes = new Map<string, number>();

/**
 * What a map card shows: an object URL for the image — or, for a PDF, for a
 * picture of the chosen page — plus the PDF's page count. Reads the saved
 * file through the storage adapter, or uses a newly chosen one from memory.
 */
function useMapPreview(adapter: StorageAdapter, propertyId: string, item: MapItem) {
  const { pending, savedImage, page } = item;
  const path = pending ? `pending:${pending.key}` : savedImage ? mapImagePath(propertyId, savedImage) : null;
  const type = mapImageType(pending ? `x.${pending.extension}` : (savedImage ?? ""));
  const { picture, pageCount } = useFilePicture(adapter, path, { type, page, bytes: pending?.bytes });
  // An image looks the same whatever `page` says; only a PDF's shape depends on it.
  const key = path && `${path}#${type === "application/pdf" ? page : 1}`;
  return {
    key,
    url: picture.status === "ready" ? picture.url : null,
    error: picture.status === "error" ? picture.message : null,
    pageCount,
  };
}
