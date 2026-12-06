import { PrintCheckbox } from "@/features/export/PrintCheckbox";
import { WritingLines } from "@/features/export/WritingLines";
import type { Assessment } from "@/lib/schema/assessment";
import { SCALES, type ChecklistSection } from "@/lib/schema/assessmentGuideline";
import { answerLabel } from "./labels";

interface ChecklistPrintProps {
  section: ChecklistSection;
  columnLabels?: Record<string, string>;
  answers: Assessment["answers"];
}

/** A worksheet section as the paper prints it: a box per answer, ticked where answered, and each note under its row. */
export function ChecklistPrint({ section, columnLabels, answers }: ChecklistPrintProps) {
  const options = SCALES[section.scale];
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="pb-1 text-left font-sans text-sm font-semibold break-after-avoid">{section.title}</caption>
      <thead>
        <tr className="border-b border-foreground/60">
          <th scope="col" className="py-1 text-left">
            <span className="sr-only">Item</span>
          </th>
          {options.map((value) => (
            <th key={value} scope="col" className="w-14 px-0.5 py-1 text-center align-bottom font-sans text-[0.65rem] leading-tight font-medium">
              {answerLabel(value, section.scale, columnLabels)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {section.rows.map((row, i) => {
          if (!("id" in row)) {
            return (
              <tr key={`heading-${i}`} className="border-b border-foreground/20 break-after-avoid">
                <th colSpan={options.length + 1} scope="colgroup" className="pt-2 pb-1 text-left font-sans text-xs font-semibold">
                  {row.heading}
                </th>
              </tr>
            );
          }
          const answer = answers[row.id];
          const label = row.writeIn && answer?.writeIn ? `${row.label}: ${answer.writeIn}` : row.label;
          return (
            <tr key={row.id} className="border-b border-foreground/20 break-inside-avoid">
              <th scope="row" className="py-1 pr-2 text-left align-top font-serif font-normal">
                {row.writeIn && !answer?.writeIn ? (
                  <span className="flex items-end gap-1">
                    {row.label}:
                    <span className="flex-1">
                      <WritingLines />
                    </span>
                  </span>
                ) : (
                  label
                )}
                {answer?.note && <span className="mt-0.5 block text-xs italic">Note: {answer.note}</span>}
              </th>
              {options.map((value) => (
                <td key={value} className="py-1 text-center align-top">
                  <PrintCheckbox
                    checked={answer?.value === value}
                    label={`${label}, ${answerLabel(value, section.scale, columnLabels)}`}
                  />
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
