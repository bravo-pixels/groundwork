import { useRef, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { SELECT_CLASS } from "@/features/actions/actionText";
import type { Photo } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import type { PhotoLibrary } from "@/stores/plan";
import { AddPhotosButton } from "./AddPhotosButton";
import { PhotoDialog } from "./PhotoDialog";
import { PhotoFilters } from "./PhotoFilters";
import { rangeBetween } from "./bulkEdit";
import { PhotoGrid, type PhotoSelection } from "./PhotoGrid";
import { PhotoTable } from "./PhotoTable";
import { SelectionBar } from "./SelectionBar";
import { byYear, isNotPlaced, newestFirst, photosWhere, type PlaceContext } from "./photoList";
import { byTag, hasTag, photosTagged, tagsWithPhotos } from "./photoTags";

interface AllPhotosProps {
  adapter: StorageAdapter;
  propertyId: string;
  library: PhotoLibrary;
  context: PlaceContext;
}

/**
 * Every photo in the plan, newest first, grouped by year or by tag, each with
 * where it belongs. Photos added here wait under *Not placed yet* until
 * they're given a place. A row of places and tags narrows what's shown: each
 * one clicked must be on the photo (docs/photos.md, *Tags*). Shown as a grid
 * or a list; in the list, or after *Select* in the grid, photos are ticked to
 * tag or place several at once (*Grid and list, and changing several photos
 * at once*). The choices are in the address
 * (`?at=…&tag=…&arrange=tag&view=list`), as on Field notes.
 */
export function AllPhotos({ adapter, propertyId, library, context }: AllPhotosProps) {
  const [params, setParams] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);
  const placesWanted = params.getAll("at");
  const tagsWanted = params.getAll("tag");
  const arrange = params.get("arrange") === "tag" ? "tag" : "year";
  const view = params.get("view") === "list" ? "list" : "grid";
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastTicked = useRef<string | null>(null);
  const filtering = placesWanted.length > 0 || tagsWanted.length > 0;

  const tags = tagsWithPhotos(library.photos);
  const notPlaced = newestFirst(library.photos.filter((photo) => isNotPlaced(photo, context)));
  // By year with nothing chosen: the photos not placed yet first, then the rest.
  // By tag, every photo is under its tags. Something chosen: the photos that
  // have every place and tag chosen.
  const notPlacedFirst = !filtering && arrange === "year";
  const shown = filtering
    ? photosTagged(
        placesWanted.reduce((photos, at) => photosWhere(photos, at, context), library.photos),
        tagsWanted,
      )
    : notPlacedFirst
      ? library.photos.filter((photo) => !isNotPlaced(photo, context))
      : library.photos;
  const groups = arrange === "tag" ? byTag(shown) : byYear(shown);
  const inOrder = uniqueById([...(notPlacedFirst ? notPlaced : []), ...groups.flatMap((group) => group.photos)]);
  // Only photos shown count as selected: a filter never leaves hidden photos to be changed.
  const selected = inOrder.filter((photo) => selectedIds.has(photo.id));
  const selecting = view === "list" || selectMode;

  function setTicked(ids: string[], on: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const selection: PhotoSelection = {
    isSelected: (photo) => selectedIds.has(photo.id),
    onToggle: (photo, range) => {
      const on = !selectedIds.has(photo.id);
      const ids = range ? rangeBetween(inOrder.map((each) => each.id), lastTicked.current, photo.id) : [photo.id];
      setTicked(ids, on);
      lastTicked.current = photo.id;
    },
  };

  function clearSelection() {
    setSelectedIds(new Set());
    lastTicked.current = null;
  }

  /** A group of photos as the chosen view shows them; `placesUnder` false for *Not placed yet*. */
  function showPhotos(photos: Photo[], caption: string, placesUnder = true) {
    if (view === "list") {
      return (
        <PhotoTable
          adapter={adapter}
          propertyId={propertyId}
          photos={photos}
          context={context}
          caption={caption}
          onOpen={(photo) => setOpenId(photo.id)}
          selection={selection}
          onToggleAll={(each, on) => setTicked(each.map((photo) => photo.id), on)}
        />
      );
    }
    return (
      <PhotoGrid
        adapter={adapter}
        propertyId={propertyId}
        photos={photos}
        context={placesUnder ? context : undefined}
        onOpen={(photo) => setOpenId(photo.id)}
        selection={selectMode ? selection : undefined}
      />
    );
  }

  function update(change: (next: URLSearchParams) => void) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        change(next);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  /** Adds or takes away one place (`at`) or tag (`tag`) from what's shown. */
  function toggle(name: "at" | "tag", value: string, on: boolean) {
    update((next) => {
      const values = next.getAll(name).filter((existing) => (name === "tag" ? !hasTag([existing], value) : existing !== value));
      next.delete(name);
      for (const kept of on ? [...values, value] : values) next.append(name, kept);
    });
  }

  return (
    <section aria-labelledby="all-photos-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="all-photos-heading" className="heading-2">
          All photos
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Every photo in your plan, wherever it's used. Old photos of your land belong here too —
          scan or photograph the print and give it the year it was taken, if you know it.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <AddPhotosButton adapter={adapter} places={[]} onAdded={(added) => added.length === 1 && setOpenId(added[0]!.id)} />
        {tags.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="photos-arrange" className="text-sm text-foreground">
              Arrange
            </label>
            <select
              id="photos-arrange"
              className={SELECT_CLASS}
              value={arrange}
              onChange={(event) => update((next) => (event.target.value === "tag" ? next.set("arrange", "tag") : next.delete("arrange")))}
            >
              <option value="year">By year</option>
              <option value="tag">By tag</option>
            </select>
          </div>
        )}
        {library.photos.length > 0 && (
          <div role="group" aria-label="View" className="flex items-center rounded-md border border-border">
            {(["grid", "list"] as const).map((each) => {
              const Icon = each === "grid" ? LayoutGrid : List;
              return (
                <Button
                  key={each}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={view === each}
                  className={view === each ? "bg-muted text-foreground" : "text-muted-foreground"}
                  onClick={() => {
                    // Each view starts with nothing ticked.
                    if (view !== each) clearSelection();
                    setSelectMode(false);
                    update((next) => (each === "list" ? next.set("view", "list") : next.delete("view")));
                  }}
                >
                  <Icon aria-hidden="true" />
                  {each === "grid" ? "Grid" : "List"}
                </Button>
              );
            })}
          </div>
        )}
        {view === "grid" && library.photos.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (selectMode) clearSelection();
              setSelectMode(!selectMode);
            }}
          >
            {selectMode ? "Done selecting" : "Select"}
          </Button>
        )}
      </div>

      {library.photos.length > 0 && (
        <div className="flex flex-col gap-2">
          <PhotoFilters
            photos={library.photos}
            context={context}
            places={placesWanted}
            tags={tagsWanted}
            onToggle={toggle}
          />
          {filtering && (
            <p className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
              {shown.length === 1 ? "1 photo has" : `${shown.length} photos have`} everything chosen.
              <Button type="button" variant="ghost" size="sm" onClick={() => update((next) => (next.delete("at"), next.delete("tag")))}>
                Show all
              </Button>
            </p>
          )}
        </div>
      )}

      {/* Shown the whole time it's possible to tick, so the photos never move under the pointer. */}
      {selecting && inOrder.length > 0 && (
        <SelectionBar
          adapter={adapter}
          selected={selected}
          shownCount={inOrder.length}
          context={context}
          onSelectAll={() => setTicked(inOrder.map((photo) => photo.id), true)}
          onClear={clearSelection}
        />
      )}

      {notPlacedFirst && notPlaced.length > 0 && (
        <section aria-labelledby="not-placed-heading" className="flex flex-col gap-3">
          <div>
            <h3 id="not-placed-heading" className="heading-3">
              Not placed yet
            </h3>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">
              Open one and choose Edit photo details to say where in your plan it belongs.
            </p>
          </div>
          {showPhotos(notPlaced, "Not placed yet", false)}
        </section>
      )}

      {library.photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">No photos yet. Add some to get started.</p>
      ) : groups.length === 0 ? (
        filtering && <p className="text-sm text-muted-foreground">No photos have all of these. Let go of one to see more.</p>
      ) : (
        groups.map((group) => (
          <div key={group.heading} className="flex flex-col gap-3">
            <h3 className="text-sm font-medium text-muted-foreground tabular-nums">
              {group.heading}
              {arrange === "tag" && <span className="font-normal"> · {group.photos.length}</span>}
            </h3>
            {showPhotos(group.photos, group.heading)}
          </div>
        ))
      )}

      {library.unreadable.length > 0 && (
        <div role="alert" className="rounded-md border border-border p-3 text-sm text-foreground">
          {library.unreadable.length === 1 ? "One photo's details" : `${library.unreadable.length} photos' details`}{" "}
          couldn't be read, so {library.unreadable.length === 1 ? "it isn't" : "they aren't"} shown. In the
          property's <code>photos</code> folder:
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {library.unreadable.map((entry) => (
              <li key={entry.sidecar}>
                {entry.sidecar} — {entry.error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <PhotoDialog
        adapter={adapter}
        propertyId={propertyId}
        photos={inOrder}
        openId={openId}
        onOpenId={setOpenId}
        context={context}
      />
    </section>
  );
}

function uniqueById(photos: Photo[]): Photo[] {
  const seen = new Set<string>();
  return photos.filter((photo) => !seen.has(photo.id) && seen.add(photo.id));
}
