import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { QuestionsSection as Section } from "@/lib/schema/assessmentGuideline";

interface QuestionsSectionProps {
  section: Section;
  responses: Record<string, string>;
  onChange: (id: string, text: string) => void;
}

/**
 * A worksheet's written questions — e.g. Economics' "Personal resources",
 * which has no answer columns on paper. Each question is a text box; one
 * with sub-points ("Currently", "In five years", "In 10 years") has a box
 * for each, as the paper lays them out.
 */
export function QuestionsSection({ section, responses, onChange }: QuestionsSectionProps) {
  const headingId = `questions-${section.id}`;

  const box = (id: string, label: string, describedBy?: string) => (
    <div key={id} className="grid gap-1.5">
      <Label htmlFor={`response-${id}`} className="font-normal">
        {label}
      </Label>
      <Textarea
        id={`response-${id}`}
        rows={2}
        aria-describedby={describedBy}
        value={responses[id] ?? ""}
        onChange={(event) => onChange(id, event.target.value)}
      />
    </div>
  );

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h3 id={headingId} className="heading-3">
        {section.title}
      </h3>
      {section.questions.map((question) =>
        question.parts ? (
          <fieldset key={question.id} className="grid gap-3">
            <legend id={`question-${question.id}`} className="mb-1 text-sm">
              {question.label}
            </legend>
            <div className="grid gap-3 pl-4">
              {question.parts.map((part) => box(part.id, part.label, `question-${question.id}`))}
            </div>
          </fieldset>
        ) : (
          box(question.id, question.label)
        ),
      )}
    </section>
  );
}
