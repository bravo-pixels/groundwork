import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Photo, Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { bulkDoneText, bulkUpdates, photoCount, tagsOn, type BulkChange } from "./bulkEdit";
import { placeChoices, placeInfo, type PlaceContext } from "./photoList";
import { tagsWithPhotos, withTag } from "./photoTags";
import { TagInput } from "./TagInput";

type Mode = "addTags" | "removeTags" | "addPlaces";

interface SelectionBarProps {
  adapter: StorageAdapter;
  /** The photos ticked, of those shown. */
  selected: Photo[];
  /** How many photos are shown — what *Select all* would tick. */
  shownCount: number;
  context: PlaceContext;
  onSelectAll: () => void;
  onClear: () => void;
}

/**
 * Above the photos once some are ticked: how many, and what can be done to
 * all of them at once — tags added or taken off, places added
 * (docs/photos.md, *Grid and list, and changing several photos at once*).
 * Each opens a small dialog; the bar then says what changed.
 */
export function SelectionBar({ adapter, selected, shownCount, context, onSelectAll, onClear }: SelectionBarProps) {
  const updatePhoto = usePlanStore((state) => state.updatePhoto);
  const allPhotos = usePlanStore((state) => state.photos?.photos) ?? [];
  const [mode, setMode] = useState<Mode | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const count = selected.length;
  const selectedTags = tagsOn(selected);

  function open(next: Mode) {
    setMode(next);
    setTags([]);
    setDraft("");
    setPlaces([]);
    setError(null);
    setDone(null);
  }

  async function apply() {
    const chosenTags = mode === "addTags" ? withTag(tags, draft) : tags;
    const change: BulkChange =
      mode === "addPlaces" ? { kind: "addPlaces", places } : { kind: mode === "addTags" ? "addTags" : "removeTags", tags: chosenTags };
    const names = change.kind === "addPlaces" ? places.map((place) => placeInfo(place, context)?.label ?? place) : chosenTags;
    const updates = bulkUpdates(selected, change);
    setSaving(true);
    setError(null);
    let changed = 0;
    for (const update of updates) {
      if (!(await updatePhoto(adapter, update.id, update.changes))) {
        const reason = usePlanStore.getState().saves.photos.error?.message ?? "Couldn't save a photo.";
        setError(`Changed ${changed} of ${photoCount(updates.length)}. ${reason} Try again.`);
        setSaving(false);
        return;
      }
      changed += 1;
    }
    setSaving(false);
    setMode(null);
    setDone(bulkDoneText(change, names, changed, count));
  }

  const ready = mode === "addPlaces" ? places.length > 0 : tags.length > 0 || (mode === "addTags" && draft.trim() !== "");
  const titles: Record<Mode, string> = {
    addTags: `Add tags to ${photoCount(count)}`,
    removeTags: `Remove tags from ${photoCount(count)}`,
    addPlaces: `Place ${photoCount(count)}`,
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        role="region"
        aria-label="Selected photos"
        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2"
      >
        <span className="mr-1 text-sm font-medium text-foreground tabular-nums" aria-live="polite">
          {count === 0 ? "Tick photos to tag or place several at once." : `${photoCount(count)} selected`}
        </span>
        <Button type="button" variant="outline" size="sm" disabled={count === 0} onClick={() => open("addTags")}>
          Add tags
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={selectedTags.length === 0}
          onClick={() => open("removeTags")}
        >
          Remove tags
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={count === 0} onClick={() => open("addPlaces")}>
          Place in…
        </Button>
        <span className="ml-auto flex items-center gap-1">
          {count < shownCount && (
            <Button type="button" variant="ghost" size="sm" onClick={onSelectAll}>
              Select all {shownCount}
            </Button>
          )}
          {count > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          )}
        </span>
      </div>
      {done && (
        <p role="status" className="text-sm text-muted-foreground">
          {done}
        </p>
      )}

      <Dialog open={mode !== null} onOpenChange={(next) => !next && !saving && setMode(null)}>
        <DialogContent>
          {mode && <DialogTitle>{titles[mode]}</DialogTitle>}
          <DialogDescription>
            {mode === "addPlaces"
              ? "Each photo keeps the places it has and is added to the ones you tick."
              : mode === "removeTags"
                ? "Tick the tags to take off. Photos without them are left as they are."
                : "Type a tag and press Return; add as many as you like. Each photo keeps the tags it has."}
          </DialogDescription>

          {mode === "addTags" && (
            <div className="grid gap-1">
              <Label htmlFor="bulk-tags">Tags to add</Label>
              <TagInput
                id="bulk-tags"
                value={tags}
                onChange={setTags}
                draft={draft}
                onDraft={setDraft}
                all={tagsWithPhotos(allPhotos)}
                listLabel="Tags to add"
              />
            </div>
          )}
          {mode === "removeTags" && (
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Tags to take off</legend>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {selectedTags.map((tag) => (
                  <CheckRow
                    key={tag}
                    id={`bulk-remove-${tag}`}
                    label={tag}
                    checked={tags.includes(tag)}
                    onChange={(on) => setTags((current) => (on ? [...current, tag] : current.filter((t) => t !== tag)))}
                  />
                ))}
              </ul>
            </fieldset>
          )}
          {mode === "addPlaces" && (
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Places to add</legend>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {placeChoices(context).map((choice) => (
                  <CheckRow
                    key={choice.place}
                    id={`bulk-place-${choice.place.replace(/[^a-z0-9-]/gi, "-")}`}
                    label={choice.label}
                    checked={places.includes(choice.place)}
                    onChange={(on) =>
                      setPlaces((current) => (on ? [...current, choice.place] : current.filter((p) => p !== choice.place)))
                    }
                  />
                ))}
              </ul>
            </fieldset>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" disabled={!ready || saving} onClick={() => void apply()}>
              {saving
                ? "Saving…"
                : mode === "removeTags"
                  ? `Remove from ${photoCount(count)}`
                  : mode === "addPlaces"
                    ? `Place ${photoCount(count)}`
                    : `Add to ${photoCount(count)}`}
            </Button>
            <Button type="button" variant="ghost" disabled={saving} onClick={() => setMode(null)}>
              Cancel
            </Button>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CheckRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <li className="flex items-center gap-2">
      <input id={id} type="checkbox" className="size-4 accent-primary" checked={checked} onChange={() => onChange(!checked)} />
      <label htmlFor={id} className="text-sm text-foreground">
        {label}
      </label>
    </li>
  );
}
