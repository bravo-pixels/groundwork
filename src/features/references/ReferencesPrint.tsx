import { PrintHeading } from "@/features/export/PrintHeading";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import type { References } from "@/lib/schema/references";
import { bibliography, citationText, citedPublications, referenceSections } from "./referenceLinks";

/** References on paper: the chosen sections' links in full, addresses written out (docs/margin-objects.md, *Print*). */
export function ReferencesPrint({ chosen, references }: { chosen: GuidelineId[]; references: References }) {
  return (
    <>
      {referenceSections(chosen, references)
        .filter((s) => s.open && s.groups.length > 0)
        .map((s) => (
          <div key={s.section} className="space-y-2">
            <PrintHeading>{s.title}</PrintHeading>
            {s.groups.map((group) => (
              <div key={group.label} className="break-inside-avoid">
                <p className="font-sans text-xs font-medium">{group.label}</p>
                <ul className="list-disc pl-5 font-serif text-sm">
                  {group.items.map((item) => (
                    <li key={item.key}>
                      {item.title}
                      {item.source && ` — ${item.source}`}
                      {item.url && <span className="block font-sans text-[0.65rem] break-all">{item.url}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
    </>
  );
}

/** Resources on paper: the bibliography, one citation per line. */
export function ResourcesPrint({ references }: { references: References }) {
  const citations = bibliography(references).filter((c) => !c.retired);
  return (
    <>
      <ol className="list-none space-y-1.5 font-serif text-sm">
        {citations.map((c) => (
          <li key={c.key} className="break-inside-avoid pl-6 -indent-6">
            {citationText(c)}
          </li>
        ))}
      </ol>
      <div>
        <PrintHeading>Other OSU publications the guidelines cite</PrintHeading>
        <ul className="mt-1 space-y-1 font-serif text-sm">
          {citedPublications(references).map((p) => (
            <li key={p.number} className="break-inside-avoid">
              {p.number}, {p.title}. <span className="font-sans text-[0.65rem] break-all">{p.url}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
