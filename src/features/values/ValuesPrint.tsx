import { PrintCheckbox } from "@/features/export/PrintCheckbox";
import { PrintHeading } from "@/features/export/PrintHeading";
import { WritingLines } from "@/features/export/WritingLines";
import { RATINGS, type Rating, type Values } from "@/lib/schema/values";
import { VALUES_WORKSHEET } from "@/lib/schema/valuesWorksheet";
import { RATING_LABELS } from "./ratingLabels";

/**
 * Worksheet 1, "My land stewardship values", as the paper lays it out: each
 * topic with a box per rating. Unused "Other" rows print as lines to write in.
 */
export function ValuesPrint({ values }: { values: Values }) {
  const rows: { key: string; label: string; rating: Rating | undefined }[] = [
    ...VALUES_WORKSHEET.topics.map((topic) => ({ key: topic.id, label: topic.label, rating: values.ratings[topic.id] })),
    ...values.others.map((other, i) => ({ key: `other-${i}`, label: `Other: ${other.label}`, rating: other.rating ?? undefined })),
  ];
  const blankOthers = Math.max(0, VALUES_WORKSHEET.otherTopicSlots - values.others.length);

  return (
    <div>
      <PrintHeading>{VALUES_WORKSHEET.title}</PrintHeading>
      <p className="mt-1 font-sans text-xs text-muted-foreground">{VALUES_WORKSHEET.question}</p>
      <table className="mt-2 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-foreground/60">
            <th scope="col" className="py-1 text-left font-sans font-medium">
              Topic
            </th>
            {RATINGS.map((rating) => (
              <th key={rating} scope="col" className="w-20 px-1 py-1 text-center font-sans text-xs font-medium">
                {RATING_LABELS[rating]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-foreground/20 break-inside-avoid">
              <th scope="row" className="py-1 pr-2 text-left font-serif font-normal">
                {row.label}
              </th>
              {RATINGS.map((rating) => (
                <td key={rating} className="text-center">
                  <PrintCheckbox checked={row.rating === rating} label={`${row.label}, ${RATING_LABELS[rating]}`} />
                </td>
              ))}
            </tr>
          ))}
          {Array.from({ length: blankOthers }, (_, i) => (
            <tr key={`blank-${i}`} className="border-b border-foreground/20 break-inside-avoid">
              <th scope="row" className="py-1 pr-2 text-left font-sans text-xs font-normal">
                <span className="flex items-end gap-1">
                  Other:
                  <span className="flex-1">
                    <WritingLines />
                  </span>
                </span>
              </th>
              {RATINGS.map((rating) => (
                <td key={rating} className="text-center">
                  <PrintCheckbox checked={false} label={`Other topic, ${RATING_LABELS[rating]}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
