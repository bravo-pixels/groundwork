import { useRef } from "react";
import type { Photo } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import type { PhotoSelection } from "./PhotoGrid";
import { PhotoImage } from "./PhotoImage";
import { photoAlt, photoDateLabel, placeInfo, type PlaceContext } from "./photoList";

interface PhotoTableProps {
  adapter: StorageAdapter;
  propertyId: string;
  photos: Photo[];
  context: PlaceContext;
  /** "2026", "wildlife", "Not placed yet" — names the table and its tick-all box. */
  caption: string;
  onOpen: (photo: Photo) => void;
  selection: PhotoSelection;
  /** The heading's tick box: every photo in this table on, or off. */
  onToggleAll: (photos: Photo[], on: boolean) => void;
}

/**
 * The Photos page's list view: a row per photo, with its picture, caption,
 * date, places and tags, and a tick box to select it (docs/photos.md, *Grid
 * and list, and changing several photos at once*). The picture or caption
 * opens the photo, as in the grid.
 */
export function PhotoTable({ adapter, propertyId, photos, context, caption, onOpen, selection, onToggleAll }: PhotoTableProps) {
  const shift = useRef(false);
  const ticked = photos.filter((photo) => selection.isSelected(photo)).length;
  const all = ticked === photos.length && photos.length > 0;
  const cell = "px-2 py-2 align-middle";
  const head = "px-2 py-1.5 text-left text-xs font-medium text-muted-foreground";

  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className="w-9" />
        <col className="w-16" />
        <col />
        <col className="w-28" />
        <col className="w-[28%]" />
        <col className="w-[18%]" />
      </colgroup>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className={head}>
            <input
              type="checkbox"
              aria-label={`Select every photo in ${caption}`}
              className="size-4 accent-primary"
              checked={all}
              ref={(element) => {
                if (element) element.indeterminate = ticked > 0 && !all;
              }}
              onChange={() => onToggleAll(photos, !all)}
            />
          </th>
          <th scope="col" className={head}>
            <span className="sr-only">Picture</span>
          </th>
          <th scope="col" className={head}>
            Caption
          </th>
          <th scope="col" className={head}>
            Date
          </th>
          <th scope="col" className={head}>
            Where
          </th>
          <th scope="col" className={head}>
            Tags
          </th>
        </tr>
      </thead>
      <tbody>
        {photos.map((photo) => {
          const places = photo.places.map((place) => placeInfo(place, context)?.label).filter(Boolean);
          const on = selection.isSelected(photo);
          return (
            <tr key={photo.id} className={"border-b border-border " + (on ? "bg-muted/60" : "")}>
              <td className={cell}>
                <input
                  type="checkbox"
                  aria-label={`Select: ${photoAlt(photo)}`}
                  className="size-4 accent-primary"
                  checked={on}
                  onClickCapture={(event) => {
                    shift.current = event.shiftKey;
                  }}
                  onChange={() => {
                    selection.onToggle(photo, shift.current);
                    shift.current = false;
                  }}
                />
              </td>
              <td className={cell}>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => onOpen(photo)}
                  className="block size-12 overflow-hidden rounded-md border border-border"
                >
                  <PhotoImage adapter={adapter} propertyId={propertyId} file={photo.file} alt="" className="size-full object-cover" />
                </button>
              </td>
              <td className={cell}>
                <button
                  type="button"
                  onClick={() => onOpen(photo)}
                  className="rounded-sm text-left outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {photo.caption ? (
                    <span className="line-clamp-2 text-foreground">{photo.caption}</span>
                  ) : (
                    <span className="text-muted-foreground">No caption</span>
                  )}
                  <span className="sr-only">, open the photo</span>
                </button>
              </td>
              <td className={`${cell} text-muted-foreground tabular-nums`}>{photoDateLabel(photo)}</td>
              <td className={`${cell} text-xs text-muted-foreground`}>
                {places.length > 0 ? places.join(" · ") : "Not placed yet"}
              </td>
              <td className={`${cell} text-xs text-muted-foreground`}>{photo.tags.length > 0 ? photo.tags.join(", ") : "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
