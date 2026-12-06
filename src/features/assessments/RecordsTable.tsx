import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import type { RecordEntry } from "@/lib/schema/assessment";
import type { RecordsSection } from "@/lib/schema/assessmentGuideline";

interface RecordsTableProps {
  section: RecordsSection;
  entries: RecordEntry[];
  onChange: (entries: RecordEntry[]) => void;
}

/**
 * A worksheet's fill-in table — e.g. Soil's "Soil type": one entry per soil,
 * each with the same fields (name, texture). The paper has two rows and
 * "Use extra paper as needed"; here there are as many as the land needs.
 */
export function RecordsTable({ section, entries, onChange }: RecordsTableProps) {
  const headingId = `records-${section.id}`;

  function update(id: string, fieldId: string, value: string) {
    onChange(
      entries.map((entry) => (entry.id === id ? { ...entry, values: { ...entry.values, [fieldId]: value } } : entry)),
    );
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="heading-3">
        {section.title}
      </h3>
      {section.instructions && <p className="max-w-prose text-sm text-muted-foreground">{section.instructions}</p>}

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">None listed yet.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-8 py-2 text-left font-medium">
                <span className="sr-only">Number</span>
              </th>
              {section.fields.map((field) => (
                <th key={field.id} scope="col" className="py-2 pr-2 text-left font-medium">
                  {field.label}
                </th>
              ))}
              <th scope="col" className="w-10">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, i) => (
              <tr key={entry.id} className="border-b border-border">
                <td className="py-1.5 text-muted-foreground">{i + 1}.</td>
                {section.fields.map((field) => (
                  <td key={field.id} className="py-1.5 pr-2">
                    {field.options ? (
                      <select
                        aria-label={`${field.label} ${i + 1}`}
                        className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
                        value={entry.values[field.id] ?? ""}
                        onChange={(event) => update(entry.id, field.id, event.target.value)}
                      >
                        <option value="">Choose</option>
                        {field.options.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <WrappingInput
                        aria-label={`${field.label} ${i + 1}`}
                        placeholder={field.example ? `e.g. ${field.example}` : undefined}
                        value={entry.values[field.id] ?? ""}
                        onChange={(event) => update(entry.id, field.id, event.target.value)}
                      />
                    )}
                  </td>
                ))}
                <td>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${section.title.toLowerCase()} ${i + 1}`}
                    onClick={() => onChange(entries.filter((other) => other.id !== entry.id))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...entries, { id: crypto.randomUUID(), values: {} }])}
        >
          <Plus aria-hidden="true" />
          Add a {section.title.toLowerCase()}
        </Button>
      </div>
      {section.afterNote && <p className="max-w-prose text-xs text-muted-foreground">{section.afterNote}</p>}
    </section>
  );
}
