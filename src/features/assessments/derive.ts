import type { Answer, ListItem } from "@/lib/schema/assessment";
import type { AssessmentGuideline, QuestionsSection } from "@/lib/schema/assessmentGuideline";

/**
 * What the Review and Summary steps offer to pick from, worked out from the
 * worksheet answers (see docs/assessments.md). Pure functions of the
 * guideline and the answers, so they're tested without any UI.
 */

type Answers = Record<string, Answer>;

/** A worksheet row as the steps refer to it. */
export interface RowRef {
  id: string;
  /** The row's label — or, for an "Other" row, what the user wrote in. */
  label: string;
  section: string;
}

interface ItemRow {
  id: string;
  label: string;
  reads?: "good-if-yes" | "concern-if-yes" | "describes";
  writeIn?: boolean;
}

function rowsOf(guideline: AssessmentGuideline, worksheetId?: string, sectionIds?: string[]) {
  return guideline.worksheets
    .filter((worksheet) => !worksheetId || worksheet.id === worksheetId)
    .flatMap((worksheet) =>
      worksheet.sections
        .filter((section) => !sectionIds || sectionIds.includes(section.id))
        .flatMap((section) =>
          // Fill-in tables have no answered rows; only checklists count here.
          (section.kind === "checklist" ? section.rows : [])
            .filter((row): row is ItemRow => "id" in row)
            .map((row) => ({ row, section, worksheet })),
        ),
    );
}

function ref(row: ItemRow, section: { title: string }, answers: Answers): RowRef {
  const writeIn = answers[row.id]?.writeIn?.trim();
  return { id: row.id, label: row.writeIn && writeIn ? `${row.label}: ${writeIn}` : row.label, section: section.title };
}

/**
 * A row answered "No" reads the opposite of its own wording — "Soil surface
 * is crusted", answered No, is a healthy condition — so say so in the label.
 */
function answeredNo(r: RowRef): RowRef {
  // A label ending in a colon (Economics' "…List any new infrastructure needs here:") would double it.
  return { ...r, label: `${r.label.replace(/:\s*$/, "")}: No` };
}

/** Rows whose answer reads as a resource concern: a concern answered "Yes", or a good thing answered "No" (given `sectionIds`, only in those sections). */
export function concernsFrom(guideline: AssessmentGuideline, answers: Answers, sectionIds?: string[]): RowRef[] {
  return rowsOf(guideline, guideline.conditionsWorksheet, sectionIds)
    .filter(({ row }) => {
      const value = answers[row.id]?.value;
      return (
        (row.reads === "concern-if-yes" && value === "yes") || (row.reads === "good-if-yes" && value === "no")
      );
    })
    .map(({ row, section }) => {
      const r = ref(row, section, answers);
      return answers[row.id]?.value === "no" ? answeredNo(r) : r;
    });
}

/** Rows whose answer reads as a healthy condition: a good thing answered "Yes", or a concern answered "No". */
export function healthyFrom(guideline: AssessmentGuideline, answers: Answers): RowRef[] {
  return rowsOf(guideline, guideline.conditionsWorksheet)
    .filter(({ row }) => {
      const value = answers[row.id]?.value;
      return (
        (row.reads === "good-if-yes" && value === "yes") || (row.reads === "concern-if-yes" && value === "no")
      );
    })
    .map(({ row, section }) => {
      const r = ref(row, section, answers);
      return answers[row.id]?.value === "no" ? answeredNo(r) : r;
    });
}

/** Rows answered "Not sure" on the worksheet the review follows (or, given `sectionIds`, in those sections of it). */
export function notSureFrom(guideline: AssessmentGuideline, answers: Answers, sectionIds?: string[]): RowRef[] {
  return rowsOf(guideline, guideline.conditionsWorksheet, sectionIds)
    .filter(({ row }) => answers[row.id]?.value === "not-sure")
    .map(({ row, section }) => ref(row, section, answers));
}

/**
 * What one system (Water Systems' A–G) offers for its action list: the
 * concerns and "Not sure" answers in the worksheet sections it draws on.
 */
export function systemSuggestions(
  guideline: AssessmentGuideline,
  answers: Answers,
  sectionIds: string[],
): (RowRef & { notSure?: true })[] {
  return [
    ...concernsFrom(guideline, answers, sectionIds),
    ...notSureFrom(guideline, answers, sectionIds).map((row) => ({ ...row, notSure: true as const })),
  ];
}

/** Practices marked "Need to do" or "Consider" — the follow-up candidates the Results page names. */
export function practicesToFollowUp(guideline: AssessmentGuideline, answers: Answers): (RowRef & { value: string })[] {
  return rowsOf(guideline)
    .filter(({ row }) => {
      const value = answers[row.id]?.value;
      return value === "need-to-do" || value === "consider";
    })
    .map(({ row, section }) => ({ ...ref(row, section, answers), value: answers[row.id]!.value! }));
}

/** A written-questions section's text boxes: one per question, or one per part where it has parts. */
export function questionBoxes(section: QuestionsSection): { id: string; label: string }[] {
  return section.questions.flatMap((question) => question.parts ?? [question]);
}

/** How many of a worksheet's rows have an answer, and its written questions a response. */
export function progress(
  guideline: AssessmentGuideline,
  worksheetId: string,
  answers: Answers,
  responses: Record<string, string> = {},
) {
  const rows = rowsOf(guideline, worksheetId);
  const boxes = guideline.worksheets
    .filter((worksheet) => worksheet.id === worksheetId)
    .flatMap((worksheet) => worksheet.sections)
    .flatMap((section) => (section.kind === "questions" ? questionBoxes(section) : []));
  return {
    answered:
      rows.filter(({ row }) => answers[row.id]?.value).length + boxes.filter((box) => responses[box.id]?.trim()).length,
    total: rows.length + boxes.length,
  };
}

/**
 * Rows grouped under their section, in worksheet order — so a list of
 * concerns can name each row's section once ("Septic systems: Are
 * facilities accessible?: No") instead of leaving it out.
 */
export function bySection(rows: RowRef[]): { section: string; labels: string[] }[] {
  const groups: { section: string; labels: string[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last?.section === row.section) last.labels.push(row.label);
    else groups.push({ section: row.section, labels: [row.label] });
  }
  return groups;
}

/** Whether a list already holds something added from this row. */
export function hasFrom(list: ListItem[], rowId: string): boolean {
  return list.some((item) => item.from === rowId);
}
