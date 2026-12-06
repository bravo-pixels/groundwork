import { PrintField } from "@/features/export/PrintField";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { Cover } from "@/lib/schema/property";

/** Template p. 1, the cover page's fields. */
export function CoverPrint({ cover }: { cover: Cover }) {
  return (
    <dl className="mt-24 space-y-4">
      <PrintField label="Name">{cover.ownerName}</PrintField>
      <PrintField label="Address">{cover.mailingAddress}</PrintField>
      <PrintField label="Email">{cover.email}</PrintField>
      <PrintField label="Date">{cover.planDate ? formatPlanDate(cover.planDate) : ""}</PrintField>
    </dl>
  );
}
