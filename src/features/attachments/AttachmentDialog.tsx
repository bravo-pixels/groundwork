import { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink as OpenIcon, FolderOpen } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { placeInfo, type PlaceInfo } from "@/features/photos/photoList";
import { ATTACHMENT_CATEGORY_LABELS, fileSize, type Attachment } from "@/lib/schema/attachment";
import { attachmentPath } from "@/lib/schema/planPaths";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { useFilePicture } from "@/lib/useFilePicture";
import { fileManagerName } from "@/lib/platform";
import { joinPath, openFile, revealFile } from "@/lib/tauri/opener";
import { usePlanStore } from "@/stores/plan";
import { useSettingsStore } from "@/stores/settings";
import { attachmentKind } from "./attachmentList";
import { usePlaceContext } from "./attachmentContext";
import { AttachmentDetailsForm } from "./AttachmentDetailsForm";

interface AttachmentDialogProps {
  adapter: StorageAdapter;
  propertyId: string;
  attachment: Attachment | null;
  onClose: () => void;
}

/**
 * One attachment, larger: a PDF page by page or an image, inside the app
 * (Decision A2); its details; Open in its app and Show in Finder (or File Explorer); Delete.
 */
export function AttachmentDialog({ adapter, propertyId, attachment, onClose }: AttachmentDialogProps) {
  return (
    <Dialog open={attachment !== null} onOpenChange={(open) => !open && onClose()}>
      {attachment && (
        <DialogContent className="max-w-4xl" aria-describedby={undefined}>
          <AttachmentView key={attachment.id} adapter={adapter} propertyId={propertyId} attachment={attachment} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function AttachmentView({ adapter, propertyId, attachment, onClose }: { adapter: StorageAdapter; propertyId: string; attachment: Attachment; onClose: () => void }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [page, setPage] = useState(1);
  const [openError, setOpenError] = useState<string | null>(null);
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const deleteAttachment = usePlanStore((state) => state.deleteAttachment);
  const context = usePlaceContext();
  const kind = attachmentKind(attachment);
  const path = kind === "other" ? null : attachmentPath(propertyId, attachment.file);
  const { picture, pageCount } = useFilePicture(adapter, path, { type: attachment.type, page, width: 1400 });
  const places = context ? attachment.places.map((p) => placeInfo(p, context)).filter((i): i is PlaceInfo => i !== null) : [];

  async function outside(how: "open" | "reveal") {
    setOpenError(null);
    if (!planFolder) return setOpenError("The plan folder isn't known.");
    const fullPath = await joinPath(planFolder, attachmentPath(propertyId, attachment.file));
    const result = how === "open" ? await openFile(fullPath) : await revealFile(fullPath);
    if (!result.ok) setOpenError(`Couldn't ${how === "open" ? "open it" : `show it in ${fileManagerName()}`}: ${result.message}`);
  }

  return (
    <div className="flex flex-col gap-4">
      <DialogTitle>{attachment.title}</DialogTitle>
      <p className="-mt-2 text-sm text-muted-foreground">
        {[ATTACHMENT_CATEGORY_LABELS[attachment.category], attachment.date && formatPlanDate(attachment.date), fileSize(attachment.size)]
          .filter(Boolean)
          .join(" · ")}
      </p>

      {mode === "edit" && context ? (
        <AttachmentDetailsForm adapter={adapter} attachment={attachment} context={context} onDone={() => setMode("view")} />
      ) : (
        <>
          <div className="flex min-h-48 items-center justify-center rounded-md border border-border bg-muted">
            {kind === "other" ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                This kind of file opens in its own app. The file is kept in your plan folder as
                <span className="block font-mono text-xs">{attachment.file}</span>
              </p>
            ) : picture.status === "ready" ? (
              <img src={picture.url} alt={kind === "pdf" ? `${attachment.title}, page ${picture.page}` : attachment.title} className="max-h-[60vh] w-auto object-contain" />
            ) : picture.status === "error" ? (
              <p role="alert" className="p-6 text-sm text-destructive">
                Couldn't show the file: {picture.message}
              </p>
            ) : (
              <p className="p-6 text-sm text-muted-foreground">Loading…</p>
            )}
          </div>
          {kind === "pdf" && picture.status === "ready" && pageCount !== null && pageCount > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <Button type="button" variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="tabular-nums">
                Page {picture.page} of {pageCount}
              </span>
              <Button type="button" variant="ghost" size="sm" disabled={page >= pageCount} onClick={() => setPage(page + 1)} aria-label="Next page">
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          )}
          {attachment.notes && <p className="text-sm whitespace-pre-line">{attachment.notes}</p>}
          {places.length > 0 && (
            <p className="text-sm text-muted-foreground">
              In your plan:{" "}
              {places.map((info, i) => (
                <span key={info.place}>
                  {i > 0 && " · "}
                  <Link to={info.to} onClick={onClose} className="underline underline-offset-2 hover:text-foreground">
                    {info.label}
                  </Link>
                </span>
              ))}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Added as “{attachment.originalName}”; kept as {attachment.file}
          </p>
          {mode === "delete" ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Delete this file from your plan folder? Your original, wherever it was, isn't touched.</span>
              <Button type="button" variant="destructive" size="sm" onClick={() => void deleteAttachment(adapter, attachment.id).then((ok) => ok && onClose())}>
                Yes, delete it
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setMode("view")}>
                Keep it
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void outside("open")}>
                <OpenIcon aria-hidden="true" />
                Open in its app
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => void outside("reveal")}>
                <FolderOpen aria-hidden="true" />
                Show in {fileManagerName()}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setMode("edit")}>
                Edit details
              </Button>
              <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setMode("delete")}>
                Delete
              </Button>
            </div>
          )}
          {openError && (
            <p role="alert" className="text-sm text-destructive">
              {openError}
            </p>
          )}
        </>
      )}
    </div>
  );
}
