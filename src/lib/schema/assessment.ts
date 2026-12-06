import { z } from "zod";
import { CONDITIONS, GUIDELINE_IDS, SCALES } from "./assessmentGuideline";
import { PlanDateSchema } from "./planDate";

/**
 * A property's work on one guideline's assessment —
 * `properties/<id>/assessments/<guideline>.json` (see docs/assessments.md):
 * worksheet answers, the review after Worksheet 1, and the summary for the
 * plan (template pp. 6–9). The worksheets themselves are program canon; this
 * is only what the user chose and wrote.
 */

/** Every answer any scale offers. Which ones a row accepts depends on its section's scale. */
const ANSWER_VALUES = [...new Set(Object.values(SCALES).flat())] as [string, ...string[]];
export const AnswerValueSchema = z.enum(ANSWER_VALUES);
export type AnswerValue = z.infer<typeof AnswerValueSchema>;

export const AnswerSchema = z.object({
  /** `null` when there's a note but no answer yet. */
  value: AnswerValueSchema.nullable(),
  note: z.string(),
  /** For an "Other" row: what it is. */
  writeIn: z.string().optional(),
});
export type Answer = z.infer<typeof AnswerSchema>;

export const OVERALL_CONDITIONS = CONDITIONS;
export type OverallCondition = (typeof OVERALL_CONDITIONS)[number];

/** One line of a list the user writes — a concern, a topic, a goal, a follow-up. */
export const ListItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  /** The worksheet row it was added from, if any. */
  from: z.string().optional(),
});
export type ListItem = z.infer<typeof ListItemSchema>;

/** One entry in a fill-in table — e.g. one soil — keyed by the table's field ids. */
export const RecordEntrySchema = z.object({
  id: z.string(),
  values: z.record(z.string(), z.string()),
});
export type RecordEntry = z.infer<typeof RecordEntrySchema>;

export const AssessmentSchema = z.object({
  schemaVersion: z.literal(1),
  guideline: z.enum(GUIDELINE_IDS),
  /** When the assessment was done — a plan date. */
  assessedOn: PlanDateSchema.nullable(),
  /** Keyed by worksheet row id, across all the guideline's worksheets. No entry = not answered. */
  answers: z.record(z.string(), AnswerSchema),
  /** Fill-in tables' entries, keyed by section id (e.g. Soil's "soil-type"). */
  records: z.record(z.string(), z.array(RecordEntrySchema)).default({}),
  /** Written answers, keyed by question or part id (e.g. Economics' "Personal resources"). Blank ones aren't kept. */
  responses: z.record(z.string(), z.string()).default({}),
  review: z.object({
    /** Healthy conditions — for guidelines whose review asks for them (Pastures). */
    healthy: z.array(ListItemSchema).default([]),
    /** Areas of concern — most important first where the guideline asks to prioritize. */
    concerns: z.array(ListItemSchema),
    overallCondition: z.enum(OVERALL_CONDITIONS).nullable(),
    /** Topics to investigate further. */
    investigate: z.array(ListItemSchema),
    /** Each system's rating and actions, keyed by system id — Water Systems' A–G. */
    systems: z
      .record(
        z.string(),
        z.object({ condition: z.enum(OVERALL_CONDITIONS).nullable(), actions: z.array(ListItemSchema) }),
      )
      .default({}),
  }),
  /** The plan template's summary boxes for this guideline. */
  summary: z.object({
    goals: z.array(ListItemSchema),
    /** Main findings — rich text, one box as on paper. */
    findings: z.string(),
    /** Potential follow-up actions — also the guideline's own "Results" page. */
    followUps: z.array(ListItemSchema),
    /** The guideline's extra summary boxes (rich text), keyed by box id — e.g. Soil's soil map units. */
    extra: z.record(z.string(), z.string()).default({}),
  }),
  updatedAt: z.iso.datetime(),
});

export type Assessment = z.infer<typeof AssessmentSchema>;
export type GuidelineIdValue = Assessment["guideline"];

export function emptyAssessment(guideline: GuidelineIdValue): Assessment {
  return {
    schemaVersion: 1,
    guideline,
    assessedOn: null,
    answers: {},
    records: {},
    responses: {},
    review: { healthy: [], concerns: [], overallCondition: null, investigate: [], systems: {} },
    summary: { goals: [], findings: "", followUps: [], extra: {} },
    updatedAt: new Date().toISOString(),
  };
}
