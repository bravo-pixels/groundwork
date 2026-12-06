import { useOutletContext } from "react-router";
import { usePlaceContext } from "@/features/attachments/attachmentContext";
import { AttachmentsList } from "@/features/attachments/AttachmentsList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Attachments (docs/margin-objects.md). */
export function AttachmentsPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const propertyId = usePlanStore((state) => state.propertyId);
  const attachments = usePlanStore((state) => state.attachments);
  const context = usePlaceContext();

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!propertyId || !attachments || !context) return null;

  return <AttachmentsList adapter={adapter} propertyId={propertyId} attachments={attachments.attachments} context={context} />;
}
