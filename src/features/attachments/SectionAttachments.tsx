import { useId, useState } from "react";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ATTACHMENT_CATEGORY_LABELS } from "@/lib/schema/attachment";
import type { Place } from "@/lib/schema/photo";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { AddAttachmentsButton } from "./AddAttachmentsButton";
import { AttachmentDialog } from "./AttachmentDialog";
import { attachmentsAt } from "./attachmentList";

interface SectionAttachmentsProps {
  adapter: StorageAdapter;
  place: Place;
  /** "this action", "this assessment" — finishes "Take … off …". */
  placeName: string;
  /** Only list them — no attaching or taking off (a field note not being edited). */
  readOnly?: boolean;
  /** 2 where the files are a section of the page (a zone's page); 3, the default, inside one. */
  level?: 2 | 3;
}

/**
 * The files attached to one place in the plan — an action, an assessment, a
 * field note (docs/margin-objects.md). Saves as it goes, so it can sit inside
 * a section's form. Taking a file off leaves it among your attachments.
 */
export function SectionAttachments({ adapter, place, placeName, readOnly, level = 3 }: SectionAttachmentsProps) {
  const Heading = level === 2 ? "h2" : "h3";
  const propertyId = usePlanStore((state) => state.propertyId);
  const library = usePlanStore((state) => state.attachments);
  const updateAttachment = usePlanStore((state) => state.updateAttachment);
  const [openId, setOpenId] = useState<string | null>(null);
  const headingId = useId();
  if (!propertyId || !library) return null;
  const here = attachmentsAt(library.attachments, place);
  if (readOnly && here.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <Heading id={headingId} className={level === 2 ? "heading-2" : "heading-3"}>
        Attachments
      </Heading>
      {here.length > 0 && (
        <ul className="flex flex-col gap-1">
          {here.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5">
                <Paperclip aria-hidden="true" className="size-3.5 text-muted-foreground" />
                <button type="button" className="text-left underline underline-offset-2 hover:text-foreground" onClick={() => setOpenId(a.id)}>
                  {a.title}
                </button>
                <span className="text-xs text-muted-foreground">
                  {[ATTACHMENT_CATEGORY_LABELS[a.category], a.date && formatPlanDate(a.date)].filter(Boolean).join(" · ")}
                </span>
              </span>
              {!readOnly && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground"
                  aria-label={`Take ${a.title} off ${placeName}`}
                  onClick={() => void updateAttachment(adapter, a.id, { places: a.places.filter((p) => p !== place) })}
                >
                  Take off
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && <AddAttachmentsButton adapter={adapter} places={[place]} label="Attach a file" />}
      <AttachmentDialog adapter={adapter} propertyId={propertyId} attachment={library.attachments.find((a) => a.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </section>
  );
}
