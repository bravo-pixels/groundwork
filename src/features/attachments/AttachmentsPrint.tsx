import { placeInfo, type PlaceContext } from "@/features/photos/photoList";
import { ATTACHMENT_CATEGORY_LABELS, type Attachment } from "@/lib/schema/attachment";
import { formatPlanDate } from "@/lib/schema/planDate";
import { sortAttachments } from "./attachmentList";

/** Attachments on paper: a list of what's kept with the plan, and where — the files themselves aren't printed. */
export function AttachmentsPrint({ attachments, context }: { attachments: Attachment[]; context: PlaceContext }) {
  const cell = "border border-foreground/40 px-1.5 py-1 align-top";
  const head = `${cell} text-left font-sans text-[0.65rem] leading-tight font-semibold`;
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr>
          <th scope="col" className={`${head} w-[28%]`}>
            Title
          </th>
          <th scope="col" className={`${head} w-[16%]`}>
            Category
          </th>
          <th scope="col" className={`${head} w-[12%]`}>
            Date
          </th>
          <th scope="col" className={`${head} w-[22%]`}>
            In the plan
          </th>
          <th scope="col" className={head}>
            File (in the plan folder's attachments)
          </th>
        </tr>
      </thead>
      <tbody className="font-serif">
        {sortAttachments(attachments, "date").map((a) => (
          <tr key={a.id} className="break-inside-avoid">
            <th scope="row" className={`${cell} text-left font-normal`}>
              {a.title}
              {a.notes && <span className="block font-sans text-[0.6rem] whitespace-pre-line">{a.notes}</span>}
            </th>
            <td className={cell}>{ATTACHMENT_CATEGORY_LABELS[a.category]}</td>
            <td className={cell}>{a.date ? formatPlanDate(a.date) : ""}</td>
            <td className={cell}>{a.places.map((p) => placeInfo(p, context)?.label).filter(Boolean).join("; ")}</td>
            <td className={`${cell} font-sans text-[0.6rem] break-all`}>{a.file}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
