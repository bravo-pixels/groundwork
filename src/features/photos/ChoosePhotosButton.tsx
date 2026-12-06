import { useState } from "react";
import { Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Photo, Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { PhotoImage } from "./PhotoImage";
import { PhotoFilters } from "./PhotoFilters";
import { byYear, photoAlt, photoDateLabel, photosWhere, type PlaceContext } from "./photoList";
import { hasTag, photosTagged } from "./photoTags";

interface ChoosePhotosButtonProps {
  adapter: StorageAdapter;
  propertyId: string;
  /** The place the chosen photos are put — a photo point, a section, a zone. */
  place: Place;
  /** "this photo point", "the property description" — finishes "Add to …". */
  placeName: string;
  context: PlaceContext;
}

/**
 * Puts photos already in the plan into one more place. Lists every photo
 * not there yet, newest first, to tick, with the Photos page's places and
 * tags to narrow the list; nothing is copied — the photo just lists one more
 * place in its sidecar. Only on a photo point's page (docs/photos.md, *Tags,
 * and choosing from your photos*): elsewhere a photo is placed from within it.
 */
export function ChoosePhotosButton({ adapter, propertyId, place, placeName, context }: ChoosePhotosButtonProps) {
  const photos = usePlanStore((state) => state.photos?.photos) ?? [];
  const updatePhoto = usePlanStore((state) => state.updatePhoto);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [placesWanted, setPlacesWanted] = useState<string[]>([]);
  const [tagsWanted, setTagsWanted] = useState<string[]>([]);
  const elsewhere = photos.filter((photo) => !photo.places.includes(place));
  const shown = photosTagged(
    placesWanted.reduce((list, at) => photosWhere(list, at, context), elsewhere),
    tagsWanted,
  );

  function narrow(name: "at" | "tag", value: string, on: boolean) {
    if (name === "at") setPlacesWanted((current) => (on ? [...current, value] : current.filter((at) => at !== value)));
    else setTagsWanted((current) => (on ? [...current, value] : current.filter((tag) => !hasTag([tag], value))));
  }

  function toggle(photo: Photo) {
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(photo.id)) next.delete(photo.id);
      else next.add(photo.id);
      return next;
    });
  }

  async function add() {
    setIsSaving(true);
    setError(null);
    for (const photo of elsewhere.filter((candidate) => chosen.has(candidate.id))) {
      if (!(await updatePhoto(adapter, photo.id, { places: [...photo.places, place] }))) {
        setError(`${usePlanStore.getState().saves.photos.error?.message ?? "Couldn't add a photo."} Try again.`);
        setIsSaving(false);
        return;
      }
    }
    setIsSaving(false);
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setChosen(new Set());
        setError(null);
        setPlacesWanted([]);
        setTagsWanted([]);
      }}
    >
      <Button type="button" variant="outline" disabled={elsewhere.length === 0} onClick={() => setOpen(true)}>
        <Images aria-hidden="true" />
        Choose from your photos
      </Button>
      <DialogContent>
        <DialogTitle>Choose from your photos</DialogTitle>
        <DialogDescription>
          Photos already in your plan. Adding one here doesn't copy it — it stays where it is, too.
        </DialogDescription>
        <PhotoFilters photos={elsewhere} context={context} places={placesWanted} tags={tagsWanted} onToggle={narrow} />
        {shown.length === 0 && <p className="text-sm text-muted-foreground">No photos have all of these.</p>}
        {byYear(shown).map((group) => (
          <fieldset key={group.heading} className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-muted-foreground tabular-nums">{group.heading}</legend>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
              {group.photos.map((photo) => (
                <li key={photo.id}>
                  <label className="flex cursor-pointer flex-col gap-1 rounded-md">
                    <PhotoImage
                      adapter={adapter}
                      propertyId={propertyId}
                      file={photo.file}
                      alt={photoAlt(photo)}
                      className="aspect-square w-full rounded-md border border-border object-cover"
                    />
                    <span className="flex items-start gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                        checked={chosen.has(photo.id)}
                        onChange={() => toggle(photo)}
                      />
                      <span>
                        <span className="tabular-nums">{photoDateLabel(photo)}</span>
                        {photo.caption && <span className="block text-muted-foreground">{photo.caption}</span>}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" disabled={chosen.size === 0 || isSaving} onClick={() => void add()}>
            {isSaving ? "Adding…" : `Add ${countText(chosen.size)}to ${placeName}`}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** "", "1 photo ", "3 photos " — how many are ticked, for the add button. */
function countText(count: number): string {
  if (count === 0) return "";
  return count === 1 ? "1 photo " : `${count} photos `;
}
