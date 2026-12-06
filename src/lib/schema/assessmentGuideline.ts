import { z } from "zod";

/**
 * A Rural Resource Guideline's assessment content — shipped program canon in
 * `program-resources/assessments/<guideline>.json`, transcribed from the
 * guideline publication (see docs/assessments.md and docs/sources.md). This
 * validates that JSON at import, so a bad edit fails loudly in tests rather
 * than quietly showing a broken worksheet.
 *
 * Row and section `id`s are what a user's answers are keyed by — never change
 * or reuse one. Labels and prompts can be corrected freely.
 */

/** The eight guidelines, by the id used for their files. */
export const GUIDELINE_IDS = [
  "forests",
  "wildfire",
  "wildlife",
  "riparian",
  "water",
  "soils",
  "pastures",
  "economics",
] as const;
export type GuidelineId = (typeof GUIDELINE_IDS)[number];

/**
 * The answer scales worksheets use. Defined here, not in the canon, because
 * answers are persisted and must be validated (see docs/assessments.md). A
 * guideline that needs a new scale adds one — an additive change.
 */
export const SCALES = {
  "yes-no": ["yes", "no", "not-sure", "na"],
  practice: ["ongoing", "completed", "need-to-do", "consider", "na"],
} as const;
export type ScaleId = keyof typeof SCALES;

/**
 * Condition ratings — a review's overall condition, or each water system's
 * (Water Systems). Defined here because the canon names which it prints.
 */
export const CONDITIONS = ["excellent", "good", "fair", "poor", "not-sure"] as const;
export type Condition = (typeof CONDITIONS)[number];

/** How a yes-no answer reads: "yes" is a healthy condition, a concern, or neither. */
export const READS = ["good-if-yes", "concern-if-yes", "describes"] as const;
export type Reads = (typeof READS)[number];

const Id = z.string().regex(/^[a-z0-9-]+$/, "Ids are lowercase-kebab-case.");
const Link = z.object({
  title: z.string().min(1),
  source: z.string().optional(),
  url: z.url(),
  /** Not in the printed guideline: added from the course's Canvas pages (docs/sources.md). */
  from: z.literal("course-2026").optional(),
});

const ItemRowSchema = z.object({
  id: Id,
  label: z.string().min(1),
  /** Required on yes-no sections; meaningless on others. Checked below. */
  reads: z.enum(READS).optional(),
  /** An "Other" row: the user names what it is. */
  writeIn: z.boolean().optional(),
  /**
   * Other guidelines the row refers to — e.g. Economics' "Water/stream" asks
   * about issues found in the Water systems and Streams assessments. The row
   * links to those assessments where the property has chosen them.
   */
  guidelines: z.array(z.enum(GUIDELINE_IDS)).optional(),
});

/** A sub-group heading inside a section — not itself answerable. */
const HeadingRowSchema = z.object({ heading: z.string().min(1) });

/** A checklist section: rows answered on one scale (the usual kind). */
const ChecklistSectionSchema = z
  .object({
    id: Id,
    kind: z.literal("checklist").default("checklist"),
    title: z.string().min(1),
    scale: z.enum(Object.keys(SCALES) as [ScaleId, ...ScaleId[]]),
    rows: z.array(z.union([ItemRowSchema, HeadingRowSchema])).min(1),
  })
  .superRefine((section, ctx) => {
    for (const row of section.rows) {
      if (!("id" in row)) continue;
      if (section.scale === "yes-no" && !row.reads) {
        ctx.addIssue({ code: "custom", message: `"${row.id}" needs "reads" (its section is yes-no).` });
      }
      if (section.scale !== "yes-no" && row.reads) {
        ctx.addIssue({ code: "custom", message: `"${row.id}" has "reads", but its section isn't yes-no.` });
      }
    }
  });

/**
 * A fill-in table: as many entries as the user needs, each with the same
 * named fields — e.g. Soil's "Soil type", one entry per NRCS soil, each with
 * a name and a texture. Answers are stored per section, not per row.
 */
const RecordsSectionSchema = z.object({
  id: Id,
  kind: z.literal("records"),
  title: z.string().min(1),
  instructions: z.string(),
  fields: z
    .array(
      z.object({
        id: Id,
        label: z.string().min(1),
        example: z.string().optional(),
        /** Shows the field as a dropdown of these, e.g. Forests' compass directions. Saved as text either way. */
        options: z.array(z.string().min(1)).min(2).optional(),
      }),
    )
    .min(1),
  /** Printed under the table, e.g. a tip. */
  afterNote: z.string().optional(),
});

/**
 * Written questions with no answer columns — e.g. Economics' "Personal
 * resources". Each question is a text box; a question with sub-points
 * ("Currently", "In five years", "In 10 years") has one box per part instead.
 * Answers are stored by question or part id.
 */
const QuestionsSectionSchema = z.object({
  id: Id,
  kind: z.literal("questions"),
  title: z.string().min(1),
  questions: z
    .array(
      z.object({
        id: Id,
        label: z.string().min(1),
        parts: z.array(z.object({ id: Id, label: z.string().min(1) })).min(2).optional(),
      }),
    )
    .min(1),
});

const SectionSchema = z.union([RecordsSectionSchema, QuestionsSectionSchema, ChecklistSectionSchema]);

const WorksheetSchema = z.object({
  id: Id,
  title: z.string().min(1),
  instructions: z.string(),
  sections: z.array(SectionSchema).min(1),
  /**
   * Column headings this worksheet prints differently, by answer — e.g.
   * Forests' "Already present" for "ongoing". Only the heading changes; the
   * answer is saved and read the same way.
   */
  columnLabels: z.record(z.string(), z.string().min(1)).optional(),
  /**
   * A list the paper asks for at the end of the worksheet. Folded into the
   * Summary's follow-up actions (see docs/assessments.md), where this prompt
   * is shown.
   */
  closingPrompt: z.string().optional(),
});

const Prompt = z.object({ prompt: z.string().min(1) });

/**
 * The review after a worksheet. Each question is present only if the
 * guideline asks it; a guideline with no review has no Review step.
 */
const ReviewSchema = z.object({
  /** The worksheet the review follows (and draws concerns from). */
  afterWorksheet: Id,
  healthy: Prompt.optional(),
  concerns: Prompt.extend({ prioritize: z.boolean() }).optional(),
  /**
   * `choices` are the ratings the paper prints, where it leaves one out
   * (Streams has no "Good"); without them, all five show.
   */
  overallCondition: Prompt.extend({ choices: z.array(z.enum(CONDITIONS)).min(2).optional() }).optional(),
  investigate: Prompt.optional(),
  /**
   * Rate each system on its own, with its own list of actions — Water
   * Systems' A–G. `choices` are the ratings the paper prints (it has no
   * "Good"); each system names the worksheet sections it draws its
   * suggestions from.
   */
  systems: Prompt.extend({
    choices: z.array(z.enum(CONDITIONS)).min(2),
    systems: z
      .array(z.object({ id: Id, title: z.string().min(1), prompt: z.string().min(1), sections: z.array(Id).min(1) }))
      .min(1),
  }).optional(),
});

export const AssessmentGuidelineSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.enum(GUIDELINE_IDS),
    publication: z.string().regex(/^E[MC] \d+$/),
    title: z.string().min(1),
    shortTitle: z.string().min(1),
    authors: z.string(),
    published: z.string(),
    url: z.url(),
    transcription: z.object({ source: z.string(), notes: z.array(z.string()) }),
    about: z.object({
      summary: z.string().min(1),
      steps: z.array(z.string().min(1)).min(1),
      /** How long the worksheets take, where the usual "30 minutes to an hour outside" doesn't fit. */
      time: z.string().optional(),
      help: z.string(),
    }),
    worksheets: z.array(WorksheetSchema).min(1),
    review: ReviewSchema.optional(),
    /**
     * Which worksheet's yes-no answers read as concerns and healthy
     * conditions — the review's worksheet, or (with no review) this.
     */
    conditionsWorksheet: Id,
    results: z.object({
      prompt: z.string().min(1),
      /**
       * Also offer the conditions worksheet's "Not sure" rows as follow-ups —
       * for a guideline whose Results prompt names that column but has no
       * review to list them in (Wildfire).
       */
      suggestNotSure: z.boolean().optional(),
    }),
    /** Boxes the plan template adds to this guideline's summary page, beyond the usual three. */
    summaryBoxes: z
      .array(
        z.object({
          id: Id,
          title: z.string().min(1),
          prompt: z.string().min(1),
          /** A records section whose entries are shown beside the box. */
          showsRecordsFrom: Id.optional(),
        }),
      )
      .default([]),
    /**
     * Shown beside the Summary's goals: questions to think about, and example
     * goals the user can add with one click (Economics, p. 8).
     */
    goalPrompts: z
      .object({ questions: z.array(z.string().min(1)), examples: z.array(z.string().min(1)) })
      .optional(),
    relatedGuidelines: z.array(Link.extend({ publication: z.string() })),
    references: z.array(Link),
    videos: z.array(Link),
  })
  .superRefine((guideline, ctx) => {
    // Answers are keyed by row (and records-section) id across the whole
    // guideline, so ids must be unique.
    const seen = new Set<string>();
    const note = (id: string) => {
      if (seen.has(id)) ctx.addIssue({ code: "custom", message: `Id "${id}" is used twice.` });
      seen.add(id);
    };
    const recordSections = new Set<string>();
    for (const worksheet of guideline.worksheets) {
      for (const section of worksheet.sections) {
        if (section.kind === "records") {
          note(section.id);
          recordSections.add(section.id);
          continue;
        }
        if (section.kind === "questions") {
          for (const question of section.questions) {
            if (question.parts) for (const part of question.parts) note(part.id);
            else note(question.id);
          }
          continue;
        }
        for (const row of section.rows) if ("id" in row) note(row.id);
      }
    }
    const worksheetIds = guideline.worksheets.map((worksheet) => worksheet.id);
    if (guideline.review && !worksheetIds.includes(guideline.review.afterWorksheet)) {
      ctx.addIssue({ code: "custom", message: `review.afterWorksheet "${guideline.review.afterWorksheet}" isn't a worksheet.` });
    }
    if (!worksheetIds.includes(guideline.conditionsWorksheet)) {
      ctx.addIssue({ code: "custom", message: `conditionsWorksheet "${guideline.conditionsWorksheet}" isn't a worksheet.` });
    }
    if (guideline.review && guideline.review.afterWorksheet !== guideline.conditionsWorksheet) {
      ctx.addIssue({ code: "custom", message: "The review must follow the conditions worksheet." });
    }
    const systems = guideline.review?.systems?.systems ?? [];
    const reviewedSections = new Set(
      guideline.worksheets
        .filter((worksheet) => worksheet.id === guideline.review?.afterWorksheet)
        .flatMap((worksheet) => worksheet.sections)
        .filter((section) => section.kind === "checklist")
        .map((section) => section.id),
    );
    const systemIds = new Set<string>();
    for (const system of systems) {
      if (systemIds.has(system.id)) ctx.addIssue({ code: "custom", message: `System "${system.id}" is listed twice.` });
      systemIds.add(system.id);
      for (const id of system.sections) {
        if (!reviewedSections.has(id)) {
          ctx.addIssue({ code: "custom", message: `System "${system.id}" draws on "${id}", which isn't a checklist section of the reviewed worksheet.` });
        }
      }
    }
    for (const worksheet of guideline.worksheets) {
      for (const section of worksheet.sections) {
        if (section.kind !== "checklist") continue;
        for (const row of section.rows) {
          if ("id" in row && row.guidelines?.includes(guideline.id)) {
            ctx.addIssue({ code: "custom", message: `"${row.id}" links to its own guideline.` });
          }
        }
      }
    }
    for (const worksheet of guideline.worksheets) {
      const values = new Set<string>(
        worksheet.sections.flatMap((section) => (section.kind === "checklist" ? SCALES[section.scale] : [])),
      );
      for (const value of Object.keys(worksheet.columnLabels ?? {})) {
        if (!values.has(value)) {
          ctx.addIssue({ code: "custom", message: `Worksheet "${worksheet.id}" relabels "${value}", which none of its sections use.` });
        }
      }
    }
    for (const box of guideline.summaryBoxes) {
      if (box.showsRecordsFrom && !recordSections.has(box.showsRecordsFrom)) {
        ctx.addIssue({ code: "custom", message: `Summary box "${box.id}" shows records from an unknown section.` });
      }
    }
  });

export type AssessmentGuideline = z.infer<typeof AssessmentGuidelineSchema>;
export type GuidelineSection = AssessmentGuideline["worksheets"][number]["sections"][number];
export type ChecklistSection = Extract<GuidelineSection, { kind: "checklist" }>;
export type RecordsSection = Extract<GuidelineSection, { kind: "records" }>;
export type QuestionsSection = Extract<GuidelineSection, { kind: "questions" }>;
