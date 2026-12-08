import { useState } from "react";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Photo } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { PhotoEditForm } from "./PhotoEditForm";
import { PhotoImage } from "./PhotoImage";
import { photoAlt, photoDateLabel, placeInfo, type PlaceContext, type PlaceInfo } from "./photoList";
import { tagPath } from "./photoTags";

interface PhotoDialogProps {
  adapter: StorageAdapter;
  propertyId: string;
  /** The list the photo was opened from, in the order shown; the arrow keys step through it. */
  photos: Photo[];
  openId: string | null;
  onOpenId: (id: string | null) => void;
  context: PlaceContext;
  /** Only look: no *Edit* or *Delete* (an action's before and after, changed on the point's own page). */
  readOnly?: boolean;
}

type Mode = "view" | "edit" | "delete";

/** One photo, larger: its date, caption and places, with editing and deleting. */
export function PhotoDialog({ adapter, propertyId, photos, openId, onOpenId, context, readOnly }: PhotoDialogProps) {
  const [mode, setMode] = useState<Mode>("view");
  const index = photos.findIndex((photo) => photo.id === openId);
  const photo = index === -1 ? null : photos[index]!;

  function step(by: number) {
    const next = photos[index + by];
    if (next) {
      setMode("view");
      onOpenId(next.id);
    }
  }

  return (
    <Dialog
      open={photo !== null}
      onOpenChange={(open) => {
        if (!open) {
          setMode("view");
          onOpenId(null);
        }
      }}
    >
      {photo && (
        <DialogContent
          className="max-w-4xl"
          aria-describedby={undefined}
          onKeyDown={(event) => {
            if (mode !== "view") return;
            if (event.key === "ArrowLeft") step(-1);
            if (event.key === "ArrowRight") step(1);
          }}
        >
          <DialogTitle className="tabular-nums">{photoDateLabel(photo)}</DialogTitle>
          {mode === "edit" ? (
            <PhotoEditForm
              adapter={adapter}
              photo={photo}
              context={context}
              onDone={() => setMode("view")}
            />
          ) : mode === "delete" ? (
            <DeletePhoto
              adapter={adapter}
              photo={photo}
              context={context}
              onCancel={() => setMode("view")}
              onDeleted={() => {
                setMode("view");
                onOpenId(null);
              }}
            />
          ) : (
            <ViewPhoto
              adapter={adapter}
              propertyId={propertyId}
              photo={photo}
              context={context}
              position={{ index, count: photos.length }}
              onStep={step}
              onEdit={readOnly ? undefined : () => setMode("edit")}
              onDelete={readOnly ? undefined : () => setMode("delete")}
              onLeave={() => onOpenId(null)}
            />
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

function placesOf(photo: Photo, context: PlaceContext): PlaceInfo[] {
  return photo.places.map((place) => placeInfo(place, context)).filter((info): info is PlaceInfo => info !== null);
}

interface ViewPhotoProps {
  adapter: StorageAdapter;
  propertyId: string;
  photo: Photo;
  context: PlaceContext;
  position: { index: number; count: number };
  onStep: (by: number) => void;
  /** Left out when the dialog is read-only. */
  onEdit?: () => void;
  onDelete?: () => void;
  onLeave: () => void;
}

function ViewPhoto({ adapter, propertyId, photo, context, position, onStep, onEdit, onDelete, onLeave }: ViewPhotoProps) {
  const places = placesOf(photo, context);
  return (
    <>
      <PhotoImage
        key={photo.id}
        adapter={adapter}
        propertyId={propertyId}
        file={photo.file}
        alt={photoAlt(photo)}
        eager
        className="max-h-[60vh] min-h-48 w-full rounded-md object-contain"
      />
      {photo.caption && <p className="max-w-prose font-serif text-base text-foreground">{photo.caption}</p>}
      <div className="text-sm text-muted-foreground">
        {places.length === 0 ? (
          "Not placed in your plan yet."
        ) : (
          <>
            In your plan:{" "}
            {places.map((info, i) => (
              <span key={info.place}>
                {i > 0 && " · "}
                <Link to={info.to} onClick={onLeave} className="text-foreground underline underline-offset-2">
                  {info.label}
                </Link>
              </span>
            ))}
          </>
        )}
      </div>
      {photo.tags.length > 0 && (
        <div className="text-sm text-muted-foreground">
          Tags:{" "}
          {photo.tags.map((tag, i) => (
            <span key={tag}>
              {i > 0 && " · "}
              <Link to={tagPath(tag)} onClick={onLeave} className="text-foreground underline underline-offset-2">
                {tag}
              </Link>
            </span>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">File: {photo.file}</p>
      <div className="flex flex-wrap items-center gap-2">
        {onEdit && (
          <Button type="button" onClick={onEdit}>
            Edit photo details
          </Button>
        )}
        {onDelete && (
          <Button type="button" variant="ghost" onClick={onDelete}>
            Delete photo
          </Button>
        )}
        <span className="flex-1" />
        {position.count > 1 && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Previous photo"
              disabled={position.index === 0}
              onClick={() => onStep(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="text-xs text-muted-foreground tabular-nums">
              {position.index + 1} of {position.count}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Next photo"
              disabled={position.index === position.count - 1}
              onClick={() => onStep(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </>
  );
}

interface DeletePhotoProps {
  adapter: StorageAdapter;
  photo: Photo;
  context: PlaceContext;
  onCancel: () => void;
  onDeleted: () => void;
}

function DeletePhoto({ adapter, photo, context, onCancel, onDeleted }: DeletePhotoProps) {
  const deletePhoto = usePlanStore((state) => state.deletePhoto);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const places = placesOf(photo, context);

  async function confirm() {
    setIsDeleting(true);
    const deleted = await deletePhoto(adapter, photo.id);
    setIsDeleting(false);
    if (deleted) onDeleted();
    else setError(`${usePlanStore.getState().saves.photos.error?.message ?? "Couldn't delete the photo."} Try again.`);
  }

  return (
    <div className="flex flex-col gap-3">
      <DialogDescription>
        This takes the photo out of your plan and removes its file, {photo.file}, from your plan folder.
      </DialogDescription>
      {places.length > 0 && (
        <p className="text-sm text-foreground">
          It's in {places.map((info) => info.label).join(", ")}. It will be gone from{" "}
          {places.length === 1 ? "there" : "all of them"}.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="destructive" disabled={isDeleting} onClick={() => void confirm()}>
          {isDeleting ? "Deleting…" : "Delete photo"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Keep it
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
