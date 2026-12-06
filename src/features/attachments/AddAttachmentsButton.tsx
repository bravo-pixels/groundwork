import { useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pdfText } from "@/lib/pdfjs";
import { attachmentExtension, fileSize, isPdf, LARGE_FILE_BYTES, type Attachment } from "@/lib/schema/attachment";
import type { Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore, type NewAttachment } from "@/stores/plan";

interface AddAttachmentsButtonProps {
  adapter: StorageAdapter;
  /** Where the new files belong; none on the Attachments page. */
  places: Place[];
  label?: string;
  onAdded?: (attachments: Attachment[]) => void;
}

/**
 * Picks files and copies them into the plan folder straight away — the
 * originals are left where they were (docs/margin-objects.md). A PDF's text
 * is read now, once, for search. Files over 50 MB are added only after a
 * yes (Decision A5).
 */
export function AddAttachmentsButton({ adapter, places, label = "Add files", onAdded }: AddAttachmentsButtonProps) {
  const addAttachments = usePlanStore((state) => state.addAttachments);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [large, setLarge] = useState<File[] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function add(files: File[]) {
    setMessage(null);
    setIsAdding(true);
    const chosen: NewAttachment[] = [];
    const refused: string[] = [];
    for (const file of files) {
      if (!attachmentExtension(file.name)) {
        refused.push(file.name);
        continue;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      chosen.push({ bytes, name: file.name, places, text: isPdf(bytes) ? await pdfText(bytes) : "" });
    }
    const added = chosen.length > 0 ? await addAttachments(adapter, chosen) : [];
    setIsAdding(false);

    const notes: string[] = [];
    if (added.length > 0) notes.push(`${added.length === 1 ? "1 file" : `${added.length} files`} added.`);
    if (refused.length > 0)
      notes.push(`${refused.join(", ")} ${refused.length === 1 ? "isn't a kind of file" : "aren't kinds of files"} Groundwork keeps.`);
    const failed = added.length < chosen.length;
    if (failed) notes.push(`${usePlanStore.getState().saves.attachments.error?.message ?? "Couldn't add the files."} Try again.`);
    setMessage({ text: notes.join(" "), isError: failed || refused.length > 0 });
    if (added.length > 0) onAdded?.(added);
  }

  function choose(files: File[]) {
    if (files.length === 0) return;
    if (files.some((file) => file.size > LARGE_FILE_BYTES)) setLarge(files);
    else void add(files);
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <input
          ref={fileInput}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            choose(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={isAdding} onClick={() => fileInput.current?.click()}>
          <Paperclip aria-hidden="true" />
          {isAdding ? "Adding…" : label}
        </Button>
      </div>
      {large && (
        <div role="alertdialog" aria-label="Large file" className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            {large
              .filter((f) => f.size > LARGE_FILE_BYTES)
              .map((f) => `${f.name} is ${fileSize(f.size)}`)
              .join("; ")}{" "}
            — it will make your plan folder larger to sync. Add it anyway?
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              const files = large;
              setLarge(null);
              void add(files);
            }}
          >
            Add it
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setLarge(null)}>
            Cancel
          </Button>
        </div>
      )}
      {message && (
        <p role={message.isError ? "alert" : "status"} className={message.isError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
