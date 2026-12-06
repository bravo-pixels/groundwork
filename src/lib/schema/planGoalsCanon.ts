import { z } from "zod";
import planGoalsJson from "../../../program-resources/plan-goals.json";

/**
 * The course's words for Goals and Priority actions — prompts, the reality
 * check questions and EM 9335's sample goals — shipped as program canon in
 * `program-resources/plan-goals.json` and validated here at import.
 */
const PlanGoalsCanonSchema = z.object({
  schemaVersion: z.literal(1),
  transcription: z.object({ source: z.string(), notes: z.array(z.string()) }),
  goals: z.object({
    prompt: z.string().min(1),
    examples: z.array(z.object({ text: z.string().min(1) })).min(1),
  }),
  realityCheck: z.object({ questions: z.array(z.string().min(1)).min(1) }),
  priorityActions: z.object({
    prompt: z.string().min(1),
    goalsVersusActions: z.string().min(1),
    smart: z.string().min(1),
  }),
});

export const PLAN_GOALS = PlanGoalsCanonSchema.parse(planGoalsJson);
