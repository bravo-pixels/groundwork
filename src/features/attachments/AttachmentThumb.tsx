import { FileSpreadsheet, FileText, File as FileIcon } from "lucide-react";
import type { Attachment } from "@/lib/schema/attachment";
import { attachmentPath } from "@/lib/schema/planPaths";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { useFilePicture } from "@/lib/useFilePicture";
import { attachmentKind } from "./attachmentList";

/** A small picture of an attachment: the image, a PDF's first page, or an icon for its kind. */
export function AttachmentThumb({ adapter, propertyId, attachment, className }: { adapter: StorageAdapter; propertyId: string; attachment: Attachment; className?: string }) {
  const path = attachmentKind(attachment) === "other" ? null : attachmentPath(propertyId, attachment.file);
  const { ref, picture } = useFilePicture(adapter, path, { type: attachment.type, width: 360, lazy: true });
  const Icon = /sheet|excel|csv/.test(attachment.type) ? FileSpreadsheet : /pdf|word|text|rtf|document/.test(attachment.type) ? FileText : FileIcon;
  return (
    <div ref={ref} className={className}>
      {picture.status === "ready" ? (
        <img src={picture.url} alt="" className="size-full object-cover object-top" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Icon aria-hidden="true" className="size-8" />
        </div>
      )}
    </div>
  );
}
