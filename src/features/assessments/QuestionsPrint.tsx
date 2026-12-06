import { PrintHeading } from "@/features/export/PrintHeading";
import { WritingLines } from "@/features/export/WritingLines";
import type { QuestionsSection } from "@/lib/schema/assessmentGuideline";

function Answer({ label, text }: { label: string; text: string | undefined }) {
  return (
    <div className="break-inside-avoid">
      <p className="font-sans text-xs font-medium">{label}</p>
      {text ? (
        <p className="mt-1 font-serif whitespace-pre-line">{text}</p>
      ) : (
        <>
          <span className="sr-only">Not filled in</span>
          <WritingLines count={3} />
        </>
      )}
    </div>
  );
}

/** Written questions (e.g. Economics' "Personal resources"): each answer, or lines to write it on. */
export function QuestionsPrint({ section, responses }: { section: QuestionsSection; responses: Record<string, string> }) {
  return (
    <div className="space-y-3">
      <PrintHeading>{section.title}</PrintHeading>
      {section.questions.map((question) =>
        question.parts ? (
          <div key={question.id} className="space-y-2">
            <p className="font-sans text-xs font-medium">{question.label}</p>
            <div className="space-y-2 pl-4">
              {question.parts.map((part) => (
                <Answer key={part.id} label={part.label} text={responses[part.id]} />
              ))}
            </div>
          </div>
        ) : (
          <Answer key={question.id} label={question.label} text={responses[question.id]} />
        ),
      )}
    </div>
  );
}
