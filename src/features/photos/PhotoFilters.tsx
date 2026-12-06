import { useId, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Photo } from "@/lib/schema/photo";
import { FilterChip } from "./FilterChip";
import { isNotPlaced, NOT_PLACED, placesWithPhotos, type PlaceContext } from "./photoList";
import { hasTag, tagsWithPhotos } from "./photoTags";

interface PhotoFiltersProps {
  /** The photos to count. */
  photos: Photo[];
  context: PlaceContext;
  /** The places chosen (`point:<id>`, `NOT_PLACED`, …). */
  places: string[];
  /** The tags chosen. */
  tags: string[];
  onToggle: (name: "at" | "tag", value: string, on: boolean) => void;
  /** Leave out the row of places (choosing photos for one place). */
  tagsOnly?: boolean;
}

/**
 * The places and tags these photos have, each a button with its count; each
 * one pressed narrows the photos to those that have it too
 * (docs/photos.md, *Tags*). With both, they're two tabs — *Your tags* first —
 * so a long list of either doesn't push the photos down; a tab says how many
 * of its own are chosen (the line under the
 * filters already says what they add up to).
 */
export function PhotoFilters({ photos, context, places, tags, onToggle, tagsOnly }: PhotoFiltersProps) {
  const placeCounts = tagsOnly ? [] : placesWithPhotos(photos, context);
  const notPlaced = tagsOnly ? 0 : photos.filter((photo) => isNotPlaced(photo, context)).length;
  const tagCounts = tagsWithPhotos(photos);
  const id = useId();
  // Opens on Places only when places, and no tags, are chosen (from the address).
  const [tab, setTab] = useState(() => (places.length > 0 && tags.length === 0 ? "places" : "tags"));
  const rowClass = "flex flex-wrap items-center gap-1.5";
  const labelClass = "mr-1 w-20 shrink-0 text-xs text-muted-foreground";
  const hasPlaces = placeCounts.length > 0 || notPlaced > 0;
  const hasTags = tagCounts.length > 0;

  const placeChips = (
    <>
      {notPlaced > 0 && (
        <FilterChip
          label="Not placed yet"
          count={notPlaced}
          on={places.includes(NOT_PLACED)}
          onToggle={(on) => onToggle("at", NOT_PLACED, on)}
        />
      )}
      {placeCounts.map((info) => (
        <FilterChip
          key={info.place}
          label={info.label}
          count={info.count}
          on={places.includes(info.place)}
          onToggle={(on) => onToggle("at", info.place, on)}
        />
      ))}
    </>
  );
  const tagChips = tagCounts.map((entry) => (
    <FilterChip
      key={entry.key}
      label={entry.tag}
      count={entry.count}
      on={hasTag(tags, entry.tag)}
      onToggle={(on) => onToggle("tag", entry.tag, on)}
    />
  ));

  if (hasPlaces && hasTags) {
    return (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Narrow the photos by">
          <TabsTrigger value="tags">
            Your tags
            {tags.length > 0 && <span aria-hidden="true" className="font-normal text-muted-foreground">· {tags.length} chosen</span>}
          </TabsTrigger>
          <TabsTrigger value="places">
            Places
            {places.length > 0 && <span aria-hidden="true" className="font-normal text-muted-foreground">· {places.length} chosen</span>}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="tags" className={rowClass}>
          {tagChips}
        </TabsContent>
        <TabsContent value="places" className={rowClass}>
          {placeChips}
        </TabsContent>
      </Tabs>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {hasPlaces && (
        <div role="group" aria-labelledby={`${id}-places`} className={rowClass}>
          <span id={`${id}-places`} className={labelClass}>
            Places
          </span>
          {placeChips}
        </div>
      )}
      {hasTags && (
        <div role="group" aria-labelledby={`${id}-tags`} className={rowClass}>
          <span id={`${id}-tags`} className={labelClass}>
            Your tags
          </span>
          {tagChips}
        </div>
      )}
    </div>
  );
}
