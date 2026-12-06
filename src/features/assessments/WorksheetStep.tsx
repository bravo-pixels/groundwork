import { useState } from "react";
import { Link } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Textarea } from "@/components/ui/textarea";
import type { Answer, AnswerValue, Assessment, RecordEntry } from "@/lib/schema/assessment";
import {
  SCALES,
  type AssessmentGuideline,
  type ChecklistSection,
  type GuidelineId,
} from "@/lib/schema/assessmentGuideline";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { cn } from "@/lib/utils";
import { usePlanStore } from "@/stores/plan";
import { guideline as guidelineEntry } from "@/lib/schema/guidelines";
import { progress, questionBoxes } from "./derive";
import { answerLabel } from "./labels";
import { QuestionsSection } from "./QuestionsSection";
import { RecordsTable } from "./RecordsTable";

type Worksheet = AssessmentGuideline["worksheets"][number];
type Section = ChecklistSection;
type Answers = Record<string, Answer>;
type Records = Assessment["records"];
type Responses = Assessment["responses"];

/** Blank written answers aren't kept. */
function tidyResponses(responses: Responses): Responses {
  return Object.fromEntries(
    Object.entries(responses)
      .map(([id, text]) => [id, text.trim()] as const)
      .filter(([, text]) => text),
  );
}

/** A fill-in entry with every field blank isn't kept. */
function tidyEntries(entries: RecordEntry[]): RecordEntry[] {
  return entries
    .map((entry) => ({
      id: entry.id,
      values: Object.fromEntries(Object.entries(entry.values).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)),
    }))
    .filter((entry) => Object.keys(entry.values).length > 0);
}

/** An answer with nothing in it isn't kept — "not answered" is no entry at all. */
function tidy(answers: Answers): Answers {
  const kept: Answers = {};
  for (const [id, answer] of Object.entries(answers)) {
    const note = answer.note.trim();
    const writeIn = answer.writeIn?.trim();
    if (answer.value === null && !note && !writeIn) continue;
    kept[id] = { value: answer.value, note, ...(writeIn ? { writeIn } : {}) };
  }
  return kept;
}

interface WorksheetStepProps {
  adapter: StorageAdapter;
  guidelineId: GuidelineId;
  guideline: AssessmentGuideline;
  worksheet: Worksheet;
  /** The saved assessment — read once. */
  initial: Assessment;
}

/**
 * One of a guideline's worksheets: each checklist section as a table with
 * its own answer columns (a section can switch scales), one radio group per
 * row, and a note under any row — the paper's "Use extra paper if
 * necessary." Fill-in sections (Soil's "Soil type") are tables of entries;
 * written-question sections (Economics' "Personal resources") are text boxes.
 */
export function WorksheetStep({ adapter, guidelineId, guideline, worksheet, initial }: WorksheetStepProps) {
  const saveAssessment = usePlanStore((state) => state.saveAssessment);
  const saveStatus = usePlanStore((state) => state.saves.assessment.status);
  const saveError = usePlanStore((state) => state.saves.assessment.error);
  const saved = usePlanStore((state) => state.assessments?.[guidelineId]) ?? initial;

  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [records, setRecords] = useState<Records>(initial.records);
  const [responses, setResponses] = useState<Responses>(initial.responses);
  const chosen = usePlanStore((state) => state.property?.assessments) ?? [];
  const [openNotes, setOpenNotes] = useState<Set<string>>(
    () => new Set(Object.entries(initial.answers).filter(([, a]) => a.note).map(([id]) => id)),
  );
  const [isSaving, setIsSaving] = useState(false);

  // Only this worksheet's rows count toward dirtiness — other steps save their own.
  const checklists = worksheet.sections.filter((section): section is ChecklistSection => section.kind === "checklist");
  const rowIds = checklists.flatMap((section) => section.rows.flatMap((row) => ("id" in row ? [row.id] : [])));
  const pick = (all: Answers) => JSON.stringify(rowIds.map((id) => all[id] ?? null));
  const recordIds = worksheet.sections.flatMap((section) => (section.kind === "records" ? [section.id] : []));
  const pickRecords = (all: Records, clean: boolean) =>
    JSON.stringify(recordIds.map((id) => (clean ? tidyEntries(all[id] ?? []) : (all[id] ?? []))));
  const boxIds = worksheet.sections.flatMap((section) =>
    section.kind === "questions" ? questionBoxes(section).map((box) => box.id) : [],
  );
  const pickResponses = (all: Responses) => JSON.stringify(boxIds.map((id) => all[id] ?? null));
  const isDirty =
    pick(tidy(answers)) !== pick(saved.answers) ||
    pickRecords(records, true) !== pickRecords(saved.records, false) ||
    pickResponses(tidyResponses(responses)) !== pickResponses(saved.responses);
  const { answered, total } = progress(guideline, worksheet.id, answers, responses);

  function update(id: string, change: Partial<Answer>) {
    setAnswers((current) => {
      const existing: Answer = current[id] ?? { value: null, note: "" };
      return { ...current, [id]: { ...existing, ...change } };
    });
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    // Keep other worksheets' saved answers; replace this worksheet's.
    const merged: Answers = { ...saved.answers };
    for (const id of rowIds) delete merged[id];
    Object.assign(merged, Object.fromEntries(Object.entries(tidy(answers)).filter(([id]) => rowIds.includes(id))));
    const mergedRecords: Records = { ...saved.records };
    for (const id of recordIds) mergedRecords[id] = tidyEntries(records[id] ?? []);
    const mergedResponses: Responses = { ...saved.responses };
    for (const id of boxIds) delete mergedResponses[id];
    Object.assign(mergedResponses, Object.fromEntries(Object.entries(tidyResponses(responses)).filter(([id]) => boxIds.includes(id))));
    const ok = await saveAssessment(adapter, guidelineId, {
      answers: merged,
      records: mergedRecords,
      responses: mergedResponses,
    });
    setIsSaving(false);
    if (ok) {
      setAnswers(merged);
      setRecords(mergedRecords);
      setResponses(mergedResponses);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div>
        <h2 className="heading-2">{worksheet.title}</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          {worksheet.instructions} Add a note to any item — where on your land, what you saw, what you're unsure
          about.
        </p>
        <p className="mt-2 text-sm text-foreground" role="status">
          {answered} of {total} answered.
        </p>
      </div>

      {worksheet.sections.map((section) =>
        section.kind === "records" ? (
          <RecordsTable
            key={section.id}
            section={section}
            entries={records[section.id] ?? []}
            onChange={(entries) => setRecords((current) => ({ ...current, [section.id]: entries }))}
          />
        ) : section.kind === "questions" ? (
          <QuestionsSection
            key={section.id}
            section={section}
            responses={responses}
            onChange={(id, text) => setResponses((current) => ({ ...current, [id]: text }))}
          />
        ) : (
          <SectionTable
            key={section.id}
            section={section}
            columnLabels={worksheet.columnLabels}
            answers={answers}
            chosen={chosen}
            openNotes={openNotes}
            onAnswer={(id, value) => update(id, { value })}
            onNote={(id, note) => update(id, { note })}
            onWriteIn={(id, writeIn) => update(id, { writeIn })}
            onToggleNote={(id) =>
              setOpenNotes((current) => {
                const next = new Set(current);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
          />
        ),
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving worksheet…" : "Save worksheet"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save this worksheet."
        />
      </div>
    </form>
  );
}

interface SectionTableProps {
  section: Section;
  /** The worksheet's own column headings, where it prints them differently. */
  columnLabels?: Record<string, string>;
  answers: Answers;
  /** The guidelines this property has chosen — rows link only to those. */
  chosen: GuidelineId[];
  openNotes: Set<string>;
  onAnswer: (id: string, value: AnswerValue | null) => void;
  onNote: (id: string, note: string) => void;
  onWriteIn: (id: string, writeIn: string) => void;
  onToggleNote: (id: string) => void;
}

function SectionTable({ section, columnLabels, answers, chosen, openNotes, onAnswer, onNote, onWriteIn, onToggleNote }: SectionTableProps) {
  const options = SCALES[section.scale] as readonly AnswerValue[];
  const columnId = (value: string) => `${section.id}-col-${value}`;

  return (
    <table className="w-full border-collapse text-sm">
      <caption className="pb-2 text-left text-base font-medium text-foreground">{section.title}</caption>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className="py-2 pr-3 text-left font-medium">
            <span className="sr-only">Item</span>
          </th>
          {options.map((value) => (
            <th
              key={value}
              id={columnId(value)}
              scope="col"
              className="w-16 px-1 py-2 text-center text-xs font-medium text-muted-foreground"
            >
              {answerLabel(value, section.scale, columnLabels)}
            </th>
          ))}
          <th scope="col" className="w-24">
            <span className="sr-only">Note and clear</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {section.rows.map((row, i) => {
          if (!("id" in row)) {
            return (
              <tr key={`heading-${i}`} className="border-b border-border">
                <th colSpan={options.length + 2} scope="colgroup" className="pt-3 pb-1 text-left font-medium">
                  {row.heading}
                </th>
              </tr>
            );
          }
          const answer = answers[row.id];
          const labelId = `row-${row.id}`;
          const noteOpen = openNotes.has(row.id);
          return [
            <tr key={row.id} className={noteOpen ? "" : "border-b border-border"}>
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                {row.writeIn ? (
                  <span id={labelId} className="flex items-center gap-2">
                    {row.label}:
                    <WrappingInput
                      aria-label={`${section.title}: other`}
                      placeholder="What is it?"
                      className="min-h-8 py-1"
                      value={answer?.writeIn ?? ""}
                      onChange={(event) => onWriteIn(row.id, event.target.value)}
                    />
                  </span>
                ) : (
                  <span id={labelId}>{row.label}</span>
                )}
                {/* Outside the label, so the links aren't read as part of each answer's name. */}
                <AssessmentLinks ids={row.guidelines ?? []} chosen={chosen} />
              </th>
              {options.map((value) => (
                <td key={value} className="px-1 py-2 text-center">
                  <input
                    type="radio"
                    name={`answer-${row.id}`}
                    value={value}
                    checked={answer?.value === value}
                    onChange={() => onAnswer(row.id, value)}
                    aria-labelledby={`${labelId} ${columnId(value)}`}
                    className="size-4 cursor-pointer accent-primary"
                  />
                </td>
              ))}
              <td className="text-right whitespace-nowrap">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-muted-foreground"
                  aria-expanded={noteOpen}
                  aria-controls={`note-${row.id}`}
                  aria-label={`${noteOpen ? "Hide" : answer?.note ? "Show" : "Add"} a note for ${row.label}`}
                  onClick={() => onToggleNote(row.id)}
                >
                  Note
                </Button>
                {/* Always laid out, hidden when there's nothing to clear, so "Note" doesn't shift. */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-7 px-2 text-xs text-muted-foreground", !answer?.value && "invisible")}
                  aria-label={`Clear the answer for ${row.label}`}
                  aria-hidden={!answer?.value}
                  tabIndex={answer?.value ? undefined : -1}
                  onClick={() => onAnswer(row.id, null)}
                >
                  Clear
                </Button>
              </td>
            </tr>,
            noteOpen && (
              <tr key={`${row.id}-note`} className="border-b border-border">
                <td colSpan={options.length + 2} className="pb-2">
                  <Textarea
                    id={`note-${row.id}`}
                    aria-label={`Note for ${row.label}`}
                    rows={2}
                    value={answer?.note ?? ""}
                    onChange={(event) => onNote(row.id, event.target.value)}
                  />
                </td>
              </tr>
            ),
          ];
        })}
      </tbody>
    </table>
  );
}

/**
 * Links from a row to the other assessments it asks about — e.g. Economics'
 * "Pasture" row to the Pastures summary. Only assessments this property has
 * chosen, and that are in Groundwork, are linked.
 */
function AssessmentLinks({ ids, chosen }: { ids: GuidelineId[]; chosen: GuidelineId[] }) {
  const linked = ids.map(guidelineEntry).filter((entry) => entry.content && chosen.includes(entry.id));
  if (linked.length === 0) return null;
  return (
    <span className="mt-0.5 block text-xs text-muted-foreground">
      See your{" "}
      {linked.map((entry, i) => (
        <span key={entry.id}>
          {i > 0 && " and "}
          <Link to={`/assessments/${entry.id}/summary`} className="underline underline-offset-2 hover:text-foreground">
            {entry.shortTitle.toLowerCase()} summary
          </Link>
        </span>
      ))}
    </span>
  );
}
