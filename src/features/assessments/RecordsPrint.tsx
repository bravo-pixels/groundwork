import type { RecordEntry } from "@/lib/schema/assessment";
import type { RecordsSection } from "@/lib/schema/assessmentGuideline";

/** How many empty rows a fill-in table prints when nothing is entered. */
const BLANK_ROWS = 3;

/** A fill-in table (e.g. Soil's soil types), with empty rows to write in if nothing is entered. */
export function RecordsPrint({ section, entries }: { section: RecordsSection; entries: RecordEntry[] }) {
  return (
    <div>
      <table className="w-full border-collapse text-sm">
        <caption className="pb-1 text-left font-sans text-sm font-semibold break-after-avoid">{section.title}</caption>
        <thead>
          <tr className="border-b border-foreground/60">
            {section.fields.map((field) => (
              <th key={field.id} scope="col" className="py-1 pr-3 text-left font-sans text-xs font-medium">
                {field.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-serif">
          {entries.map((entry) => (
            <tr key={entry.id} className="border-b border-foreground/20 break-inside-avoid">
              {section.fields.map((field) => (
                <td key={field.id} className="py-1 pr-3 align-top">
                  {entry.values[field.id] ?? ""}
                </td>
              ))}
            </tr>
          ))}
          {entries.length === 0 &&
            Array.from({ length: BLANK_ROWS }, (_, i) => (
              <tr key={i} className="h-7 border-b border-foreground/40" aria-hidden="true">
                {section.fields.map((field) => (
                  <td key={field.id} />
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {section.afterNote && <p className="mt-1 font-sans text-xs text-muted-foreground">{section.afterNote}</p>}
    </div>
  );
}
