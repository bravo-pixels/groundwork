import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { photoExtension, type Photo, type Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore, type NewPhoto } from "@/stores/plan";
import { exifDate } from "./exifDate";

interface AddPhotosButtonProps {
  adapter: StorageAdapter;
  /** Where the new photos belong; none for photos added on the Photos page. */
  places: Place[];
  onAdded?: (photos: Photo[]) => void;
  /** Take a single photo — one replacing another. */
  single?: boolean;
}

/**
 * Picks photos with the webview's own file chooser and adds them to the plan
 * straight away — there's no separate save step. A JPEG's date comes from
 * the camera if it recorded one; the user can change it afterwards.
 */
export function AddPhotosButton({ adapter, places, onAdded, single }: AddPhotosButtonProps) {
  const addPhotos = usePlanStore((state) => state.addPhotos);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;
    setMessage(null);
    setIsAdding(true);
    const chosen: NewPhoto[] = [];
    const refused: string[] = [];
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const extension = photoExtension(bytes);
      if (!extension) {
        refused.push(file.name);
        continue;
      }
      chosen.push({
        bytes,
        takenOn: extension === "jpg" ? exifDate(bytes) : null,
        caption: "",
        places,
        originalName: file.name,
      });
    }

    const added = chosen.length > 0 ? await addPhotos(adapter, chosen) : [];
    setIsAdding(false);

    const notes: string[] = [];
    if (added.length > 0) notes.push(`${added.length === 1 ? "1 photo" : `${added.length} photos`} added.`);
    if (refused.length > 0) {
      notes.push(`${refused.join(", ")} ${refused.length === 1 ? "isn't" : "aren't"} a JPEG, PNG or HEIC photo.`);
    }
    const failed = added.length < chosen.length;
    if (failed) notes.push(`${usePlanStore.getState().saves.photos.error?.message ?? "Couldn't add the photos."} Try again.`);
    setMessage({ text: notes.join(" "), isError: failed || refused.length > 0 });
    if (added.length > 0) onAdded?.(added);
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/heic,.heic"
        multiple={!single}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void handleFiles(Array.from(event.target.files ?? []));
          event.target.value = ""; // so choosing the same file again still fires
        }}
      />
      <div>
        <Button type="button" variant="outline" disabled={isAdding} onClick={() => fileInput.current?.click()}>
          <ImagePlus aria-hidden="true" />
          {isAdding ? (single ? "Adding photo…" : "Adding photos…") : single ? "Add a new photo" : "Add photos"}
        </Button>
      </div>
      {message && (
        <p role={message.isError ? "alert" : "status"} className={message.isError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
